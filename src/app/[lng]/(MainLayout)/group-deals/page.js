"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Col, Input, Row, Table } from "reactstrap";
import { v2, v2Message } from "@/Utils/AxiosUtils/apiV2";
import { Empty, ErrorBox, Loading, Pager, Tabs, V2Card } from "@/Components/V2/V2UI";
import { DealStatus, JoinProgress, PriceCell, timeLeft } from "@/Components/V2/DealBits";

const TABS = [
  { value: "live", label: "Live" },
  { value: "upcoming", label: "Upcoming" },
  { value: "pending_review", label: "Waiting for review" },
  { value: "draft", label: "Drafts" },
  { value: "unlocked", label: "Unlocked" },
  { value: "ended", label: "Ended" },
];

const GroupDeals = () => {
  const { lng } = useParams();
  const router = useRouter();
  const [tab, setTab] = useState("live");
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const t = setTimeout(() => {
      setTerm(search.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [search]);

  const summary = useQuery({ queryKey: ["v2-deals-summary"], queryFn: async () => (await v2.get("admin/group-deals-summary")).data.data });
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["v2-deals", tab, term, page],
    keepPreviousData: true,
    queryFn: async () => (await v2.get("admin/group-deals", { params: { tab, search: term || undefined, page } })).data,
  });

  const stats = [
    { label: "Live now", value: summary.data?.live },
    { label: "Waiting for review", value: summary.data?.pending_review },
    { label: "Joined today", value: summary.data?.joined_today },
    { label: "Unlocked, awaiting payment", value: summary.data?.unlocked },
  ];

  return (
    <Col sm="12">
      <Row className="g-3 mb-3">
        {stats.map((s) => (
          <Col key={s.label} xs="6" xl="3">
            <div className="bg-white rounded-3 border p-3 h-100">
              <div className="text-muted" style={{ fontSize: 13 }}>{s.label}</div>
              <div className="fw-bold mt-1" style={{ fontSize: 24 }}>{s.value ?? "–"}</div>
            </div>
          </Col>
        ))}
      </Row>
      <V2Card
        title="Group deals"
        subtitle="Shoppers join for ₹1. When the group fills before the timer ends, everyone pays the group price."
        actions={
          <Link href={`/${lng}/group-deals/create`} className="btn btn-theme btn-primary">
            Create deal
          </Link>
        }
      >
        <Tabs
          value={tab}
          onChange={(v) => {
            setTab(v);
            setPage(1);
          }}
          items={TABS.map((t) => ({ ...t, count: data?.counts?.[t.value] }))}
        />
        <Input className="mb-3" style={{ maxWidth: 360 }} placeholder="Search by deal or seller" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search deals" />

        {isLoading ? (
          <Loading />
        ) : isError ? (
          <ErrorBox message={v2Message(error)} onRetry={refetch} />
        ) : !data?.data?.length ? (
          <Empty title="No deals here">{tab === "live" ? "Create a deal, or publish one from Drafts or Waiting for review." : "Deals move between tabs as they start, fill and end."}</Empty>
        ) : (
          <>
            <div className="table-responsive border-table">
              <Table className="theme-table align-middle mb-0">
                <thead>
                  <tr>
                    <th>Deal</th>
                    <th>Seller</th>
                    <th>Group price</th>
                    <th>Joined</th>
                    <th>Time</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.data.map((d) => (
                    <tr key={d.id} style={{ cursor: "pointer" }} onClick={() => router.push(`/${lng}/group-deals/${d.id}`)}>
                      <td>
                        <div className="d-flex align-items-center gap-2">
                          {d.image_url ? (
                            <img src={d.image_url} alt="" width="40" height="40" style={{ objectFit: "contain", borderRadius: 6 }} />
                          ) : (
                            <div style={{ width: 40, height: 40, borderRadius: 6, background: "#f1f3f6" }} />
                          )}
                          <div>
                            <Link href={`/${lng}/group-deals/${d.id}`} className="fw-semibold" onClick={(e) => e.stopPropagation()}>
                              {d.title}
                            </Link>
                            {d.is_hot ? <span className="ms-2 badge bg-warning text-dark">Hot</span> : null}
                            <div className="text-muted" style={{ fontSize: 13 }}>
                              #{d.id}
                              {d.created_by_type === "seller" ? " · made by the seller" : ""}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>{d.seller_name}</td>
                      <td>
                        <PriceCell d={d} />
                      </td>
                      <td>
                        <JoinProgress joined={d.joined_count} target={d.target_count} />
                      </td>
                      <td className="text-nowrap" style={{ fontSize: 14 }}>{timeLeft(d)}</td>
                      <td>
                        <DealStatus status={d.effective_status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
            <Pager meta={data.meta} onPage={setPage} />
          </>
        )}
      </V2Card>
    </Col>
  );
};

export default GroupDeals;
