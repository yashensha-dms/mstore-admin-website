"use client";
import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Col, Modal, ModalBody, ModalFooter, ModalHeader, Table } from "reactstrap";
import { v2, v2FieldErrors, v2Message } from "@/Utils/AxiosUtils/apiV2";
import { ToastNotification } from "@/Utils/CustomFunctions/ToastNotification";
import { Empty, ErrorBox, Field, Loading, Pager, StatusBadge, Tabs, V2Card, dateTime } from "@/Components/V2/V2UI";

// Requests from the "Sell on Labm" form on the website
const SellerApplications = () => {
  const { lng } = useParams();
  const qc = useQueryClient();
  const [status, setStatus] = useState("new");
  const [page, setPage] = useState(1);
  const [approve, setApprove] = useState(null);
  const [form, setForm] = useState({ password: "", email: "" });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["v2-seller-applications", status, page],
    keepPreviousData: true,
    queryFn: async () => (await v2.get("admin/seller-applications", { params: { status: status || undefined, page } })).data,
  });
  const counts = data?.counts || {};
  const reload = () => qc.invalidateQueries({ queryKey: ["v2-seller-applications"] });

  const update = async (a, body, message) => {
    try {
      await v2.patch(`admin/seller-applications/${a.id}`, body);
      ToastNotification("success", message);
      reload();
    } catch (e) {
      ToastNotification("error", v2Message(e));
    }
  };

  const doApprove = async () => {
    setBusy(true);
    setErrors({});
    try {
      const res = await v2.post(`admin/seller-applications/${approve.id}/approve`, { password: form.password, ...(form.email ? { email: form.email } : {}) });
      ToastNotification("success", `${res.data.data.name} is now a seller. Share the password with ${approve.name}.`);
      setApprove(null);
      reload();
      qc.invalidateQueries({ queryKey: ["v2-sellers"] });
    } catch (e) {
      setErrors(v2FieldErrors(e));
      ToastNotification("error", v2Message(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Col sm="12">
      <V2Card title="Seller applications" subtitle="Requests from the Sell on Labm form on the website. Call the business, then approve or reject.">
        <Tabs
          value={status}
          onChange={(v) => {
            setStatus(v);
            setPage(1);
          }}
          items={[
            { value: "new", label: "New", count: counts.new || 0 },
            { value: "contacted", label: "Contacted", count: counts.contacted || 0 },
            { value: "approved", label: "Approved", count: counts.approved || 0 },
            { value: "rejected", label: "Rejected", count: counts.rejected || 0 },
          ]}
        />
        {isLoading ? (
          <Loading />
        ) : isError ? (
          <ErrorBox message={v2Message(error)} onRetry={refetch} />
        ) : !data?.data?.length ? (
          <Empty title="Nothing here">New requests from the website show up in the New tab.</Empty>
        ) : (
          <>
            <div className="table-responsive border-table">
              <Table className="theme-table align-middle mb-0">
                <thead>
                  <tr>
                    <th>Business</th>
                    <th>Contact</th>
                    <th>City</th>
                    <th>Sells</th>
                    <th>Received</th>
                    <th>Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {data.data.map((a) => (
                    <tr key={a.id}>
                      <td>
                        <div className="fw-semibold">{a.business}</div>
                        {a.message && <div className="text-muted" style={{ fontSize: 13, maxWidth: 320 }}>{a.message}</div>}
                      </td>
                      <td>
                        {a.name}
                        <div>
                          <a href={`tel:+91${a.phone}`}>+91 {a.phone}</a>
                        </div>
                      </td>
                      <td>{a.city}</td>
                      <td>{a.category}</td>
                      <td className="text-nowrap">{dateTime(a.created_at)}</td>
                      <td>
                        <StatusBadge value={a.status} />
                      </td>
                      <td className="text-end text-nowrap">
                        {a.status === "approved" ? (
                          a.seller_id && (
                            <Link href={`/${lng}/sellers/${a.seller_id}`} className="btn btn-sm btn-light border">
                              Open seller
                            </Link>
                          )
                        ) : (
                          <>
                            {a.status === "new" && (
                              <Button size="sm" color="light" className="border me-2" onClick={() => update(a, { status: "contacted" }, "Marked as contacted.")}>
                                Contacted
                              </Button>
                            )}
                            {a.status !== "rejected" && (
                              <Button size="sm" color="danger" outline className="me-2" onClick={() => update(a, { status: "rejected" }, "Application rejected.")}>
                                Reject
                              </Button>
                            )}
                            <Button
                              size="sm"
                              color="success"
                              onClick={() => {
                                setApprove(a);
                                setForm({ password: "", email: "" });
                                setErrors({});
                              }}
                            >
                              Approve
                            </Button>
                          </>
                        )}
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

      <Modal isOpen={!!approve} toggle={() => setApprove(null)} centered>
        <ModalHeader toggle={() => setApprove(null)}>Approve {approve?.business}</ModalHeader>
        <ModalBody>
          <p>
            This creates the seller and an owner login for {approve?.name} (+91 {approve?.phone}). Then assign their products from the seller's page.
          </p>
          <Field label="Email for the login" name="email" type="email" value={form.email} onChange={(k, v) => setForm((p) => ({ ...p, [k]: v }))} error={errors.email} hint="Optional" />
          <Field label="Password" name="password" value={form.password} onChange={(k, v) => setForm((p) => ({ ...p, [k]: v }))} error={errors.password} required hint="At least 8 characters. Share it with the owner privately." autoComplete="new-password" />
        </ModalBody>
        <ModalFooter>
          <Button color="light" className="border" onClick={() => setApprove(null)}>
            Cancel
          </Button>
          <Button color="success" disabled={busy} onClick={doApprove}>
            {busy ? "Approving…" : "Approve and create seller"}
          </Button>
        </ModalFooter>
      </Modal>
    </Col>
  );
};

export default SellerApplications;
