"use client";
import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Table } from "reactstrap";
import { sellerApi, v2Message } from "@/Utils/AxiosUtils/apiV2";
import { Empty, ErrorBox, Loading, Pager, Tabs, V2Card } from "@/Components/V2/V2UI";
import { DealStatus, JoinProgress, PriceCell, timeLeft } from "@/Components/V2/DealBits";
import useSellerMe from "@/Components/V2/useSellerMe";

const SellerDeals = () => {
  const { lng } = useParams();
  const router = useRouter();
  const { data: me } = useSellerMe();
  const isOwner = me?.user?.role === "owner";
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["seller-deals", status, page],
    keepPreviousData: true,
    queryFn: async () => (await sellerApi.get("seller/group-deals", { params: { status: status || undefined, page } })).data,
  });

  return (
    <V2Card
      title="Group deals"
      subtitle="Create a deal for one of your products and send it to Labm. Once approved, it goes live in the app."
      actions={
        isOwner && (
          <Link href={`/${lng}/seller-portal/deals/create`} className="btn btn-primary">
            Create deal
          </Link>
        )
      }
    >
      <Tabs
        value={status}
        onChange={(v) => {
          setStatus(v);
          setPage(1);
        }}
        items={[
          { value: "", label: "All" },
          { value: "draft", label: "Drafts" },
          { value: "pending_review", label: "Waiting for review" },
          { value: "live", label: "Live" },
          { value: "upcoming", label: "Upcoming" },
          { value: "unlocked", label: "Unlocked" },
          { value: "expired", label: "Ended" },
        ]}
      />
      {isLoading ? (
        <Loading />
      ) : isError ? (
        <ErrorBox message={v2Message(error)} onRetry={refetch} />
      ) : !data?.data?.length ? (
        <Empty title="No deals here">{isOwner ? "Create your first group deal to reach more shoppers." : "Your store owner creates group deals."}</Empty>
      ) : (
        <>
          <div className="table-responsive">
            <Table className="align-middle mb-0">
              <thead>
                <tr>
                  <th>Deal</th>
                  <th>Group price</th>
                  <th>Joined</th>
                  <th>Time</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {data.data.map((d) => (
                  <tr key={d.id} style={{ cursor: "pointer" }} onClick={() => router.push(`/${lng}/seller-portal/deals/${d.id}`)}>
                    <td>
                      <Link href={`/${lng}/seller-portal/deals/${d.id}`} className="fw-semibold" onClick={(e) => e.stopPropagation()}>
                        {d.title}
                      </Link>
                      {d.status === "draft" && d.review_note && <div className="text-warning" style={{ fontSize: 13 }}>Labm asked for changes</div>}
                    </td>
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
  );
};

export default SellerDeals;
