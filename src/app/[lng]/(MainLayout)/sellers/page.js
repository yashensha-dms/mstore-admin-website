"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Col, Input, Table } from "reactstrap";
import { v2, v2Message } from "@/Utils/AxiosUtils/apiV2";
import { Empty, ErrorBox, Loading, Pager, StatusBadge, Tabs, V2Card, money } from "@/Components/V2/V2UI";

// Labm sellers (stored in apiv2). Admins create sellers, give them a portal
// login and assign catalogue products to them.
const SellersPage = () => {
  const { lng } = useParams();
  const router = useRouter();
  const [status, setStatus] = useState("");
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

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["v2-sellers", status, term, page],
    keepPreviousData: true,
    queryFn: async () => (await v2.get("admin/sellers", { params: { status: status || undefined, search: term || undefined, page } })).data,
  });

  const counts = data?.counts || {};
  const all = Object.values(counts).reduce((a, b) => a + b, 0);

  return (
    <Col sm="12">
      <V2Card
        title="Sellers"
        subtitle="Stores that sell on Labm. Each seller gets a page in the app and its own portal login."
        actions={
          <Link href={`/${lng}/sellers/create`} className="btn btn-theme btn-primary">
            Add seller
          </Link>
        }
      >
        <Tabs
          value={status}
          onChange={(v) => {
            setStatus(v);
            setPage(1);
          }}
          items={[
            { value: "", label: "All", count: all },
            { value: "active", label: "Active", count: counts.active || 0 },
            { value: "pending", label: "Pending", count: counts.pending || 0 },
            { value: "suspended", label: "Suspended", count: counts.suspended || 0 },
          ]}
        />
        <Input className="mb-3" style={{ maxWidth: 360 }} placeholder="Search by name, city or phone" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search sellers" />

        {isLoading ? (
          <Loading />
        ) : isError ? (
          <ErrorBox message={v2Message(error)} onRetry={refetch} />
        ) : !data?.data?.length ? (
          <Empty title={term || status ? "No sellers match" : "No sellers yet"}>
            {term || status ? "Try another search or tab." : "Add your first seller, or approve a request from Seller applications."}
          </Empty>
        ) : (
          <>
            <div className="table-responsive border-table">
              <Table className="theme-table align-middle mb-0">
                <thead>
                  <tr>
                    <th>Seller</th>
                    <th>City</th>
                    <th>Products</th>
                    <th>Logins</th>
                    <th>Delivery</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.data.map((s) => (
                    <tr key={s.id} style={{ cursor: "pointer" }} onClick={() => router.push(`/${lng}/sellers/${s.id}`)}>
                      <td>
                        <div className="d-flex align-items-center gap-2">
                          {s.logo_url ? (
                            <img src={s.logo_url} alt="" width="36" height="36" style={{ objectFit: "cover", borderRadius: 8 }} />
                          ) : (
                            <div className="d-flex align-items-center justify-content-center fw-bold" style={{ width: 36, height: 36, borderRadius: 8, background: "#E6ECF7", color: "#0B2253" }}>
                              {s.name.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <Link href={`/${lng}/sellers/${s.id}`} className="fw-semibold" onClick={(e) => e.stopPropagation()}>
                              {s.name}
                            </Link>
                            {s.is_verified ? <span className="ms-2 badge bg-info-subtle text-info border">Verified</span> : null}
                            <div className="text-muted" style={{ fontSize: 13 }}>/{s.slug}</div>
                          </div>
                        </div>
                      </td>
                      <td>{s.city || "—"}</td>
                      <td>{s.product_count}</td>
                      <td>{s.user_count}</td>
                      <td>{money(s.delivery_charge)}</td>
                      <td>
                        <StatusBadge value={s.status} />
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

export default SellersPage;
