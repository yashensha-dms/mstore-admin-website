"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Col, Modal, ModalBody, ModalFooter, ModalHeader, Row, Table } from "reactstrap";
import { v2, v2FieldErrors, v2Message } from "@/Utils/AxiosUtils/apiV2";
import { ToastNotification } from "@/Utils/CustomFunctions/ToastNotification";
import { ErrorBox, Field, Loading, V2Card, dateTime, money } from "@/Components/V2/V2UI";
import { DealStatus, JoinProgress, timeLeft } from "@/Components/V2/DealBits";
import DealForm, { dealToForm, formToBody } from "@/Components/V2/DealForm";

const ACTIONS = {
  "deal.created": "Deal created",
  "deal.updated": "Deal changed",
  "deal.published": "Published",
  "deal.submitted": "Sent for review by the seller",
  "deal.sent_back": "Sent back to the seller",
  "deal.cancelled": "Cancelled",
  "deal.deleted": "Deleted",
};

const RES_LABELS = {
  pending_reservation_payment: "Paying ₹1",
  reserved: "Joined",
  awaiting_balance: "Unlocked, to pay",
  paid: "Paid in full",
  expired_refunded: "Refunded",
  cancelled: "Left",
};

const DealDetails = () => {
  const { lng, dealId } = useParams();
  const router = useRouter();
  const qc = useQueryClient();
  const { data: deal, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["v2-deal", dealId],
    queryFn: async () => (await v2.get(`admin/group-deals/${dealId}`)).data.data,
  });
  const [values, setValues] = useState(null);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(null);
  const [modal, setModal] = useState(null); // 'send-back' | 'cancel' | 'delete'
  const [note, setNote] = useState("");

  useEffect(() => {
    if (deal) setValues(dealToForm(deal));
  }, [deal]);

  if (isLoading || (!values && !isError)) return <Loading />;
  if (isError) return <ErrorBox message={v2Message(error)} onRetry={refetch} />;

  const status = deal.effective_status;
  const editable = !["expired", "cancelled", "unlocked"].includes(status);
  const reload = () => {
    qc.invalidateQueries({ queryKey: ["v2-deal", dealId] });
    qc.invalidateQueries({ queryKey: ["v2-deals"] });
    qc.invalidateQueries({ queryKey: ["v2-deals-summary"] });
  };

  const run = async (key, fn, success) => {
    setBusy(key);
    setErrors({});
    try {
      await fn();
      ToastNotification("success", success);
      setModal(null);
      setNote("");
      reload();
      return true;
    } catch (err) {
      setErrors(v2FieldErrors(err));
      ToastNotification("error", v2Message(err));
      return false;
    } finally {
      setBusy(null);
    }
  };

  const save = () => {
    const body = formToBody(values, dealToForm(deal));
    if (!Object.keys(body).length) return ToastNotification("info", "No changes to save.");
    return run("save", () => v2.patch(`admin/group-deals/${dealId}`, body), "Deal saved.");
  };

  // Publishing a draft with unsaved edits: save first
  const publish = async () => {
    const body = formToBody(values, dealToForm(deal));
    if (Object.keys(body).length) {
      const ok = await run("publish", () => v2.patch(`admin/group-deals/${dealId}`, body), "Changes saved.");
      if (!ok) return;
    }
    run("publish", () => v2.post(`admin/group-deals/${dealId}/publish`), deal.status === "pending_review" ? "Approved and published." : "Deal published.");
  };

  const r = deal.reservations || {};
  const joinedTotal = Object.entries(r)
    .filter(([k]) => !["cancelled", "pending_reservation_payment"].includes(k))
    .reduce((a, [, v]) => a + v, 0);

  return (
    <Col sm="12">
      {deal.status === "pending_review" && (
        <div className="alert alert-warning d-flex flex-wrap align-items-center justify-content-between gap-2">
          <span>
            <strong>{deal.seller?.name}</strong> sent this deal for review {dateTime(deal.submitted_at)}. Check the prices and details, then approve it or send it back.
          </span>
        </div>
      )}
      {deal.status === "draft" && deal.review_note && (
        <div className="alert alert-secondary">
          Sent back to the seller: <em>{deal.review_note}</em>
        </div>
      )}

      <Row className="g-3">
        <Col xl="8">
          <V2Card
            title={
              <span className="d-inline-flex align-items-center gap-2">
                {deal.title} <DealStatus status={status} />
              </span>
            }
            subtitle={
              <>
                #{deal.id} ·{" "}
                <Link href={`/${lng}/sellers/${deal.seller_id}`}>{deal.seller?.name}</Link> · {timeLeft(deal)}
              </>
            }
            actions={
              <Link href={`/${lng}/group-deals`} className="btn btn-light border">
                All deals
              </Link>
            }
          >
            {editable ? (
              <form
                noValidate
                onSubmit={(e) => {
                  e.preventDefault();
                  save();
                }}
              >
                <DealForm values={values} setValues={setValues} errors={errors} mode="admin" joinedCount={deal.joined_count} />
                <div className="d-flex flex-wrap justify-content-end gap-2 mt-3">
                  {["draft", "pending_review", "cancelled"].includes(deal.status) && (
                    <Button type="button" color="danger" outline onClick={() => setModal("delete")}>
                      Delete
                    </Button>
                  )}
                  {["upcoming", "live"].includes(deal.status) && (
                    <Button type="button" color="danger" outline onClick={() => setModal("cancel")}>
                      Cancel deal
                    </Button>
                  )}
                  {deal.status === "pending_review" && (
                    <Button type="button" color="warning" outline onClick={() => setModal("send-back")}>
                      Send back to seller
                    </Button>
                  )}
                  <Button type="submit" color={["draft", "pending_review"].includes(deal.status) ? "light" : "primary"} className={["draft", "pending_review"].includes(deal.status) ? "border" : ""} disabled={!!busy}>
                    {busy === "save" ? "Saving…" : "Save changes"}
                  </Button>
                  {["draft", "pending_review"].includes(deal.status) && (
                    <Button type="button" color="primary" disabled={!!busy} onClick={publish}>
                      {busy === "publish" ? "Publishing…" : deal.status === "pending_review" ? "Approve and publish" : "Publish deal"}
                    </Button>
                  )}
                </div>
              </form>
            ) : (
              <>
                <p className="text-muted">
                  {status === "unlocked" ? "The group filled up, so the deal can't be edited. Orders follow once people pay the balance." : "This deal has ended and can't be edited."}
                </p>
                <Table className="mb-0">
                  <tbody>
                    <tr><th style={{ width: 220 }}>Group price</th><td>{money(deal.deal_price)} (buy alone {money(deal.regular_price)}, MRP {money(deal.mrp)})</td></tr>
                    <tr><th>Joining amount</th><td>{money(deal.reservation_amount)}</td></tr>
                    <tr><th>Ran</th><td>{dateTime(deal.starts_at)} to {dateTime(deal.ends_at)}</td></tr>
                    {deal.review_note && status === "cancelled" && <tr><th>Reason</th><td>{deal.review_note}</td></tr>}
                  </tbody>
                </Table>
                {status === "cancelled" && (
                  <div className="d-flex justify-content-end mt-3">
                    <Button color="danger" outline onClick={() => setModal("delete")}>
                      Delete
                    </Button>
                  </div>
                )}
              </>
            )}
          </V2Card>
        </Col>

        <Col xl="4">
          <V2Card title="Group">
            <JoinProgress joined={deal.joined_count} target={deal.target_count} />
            <div className="text-muted mt-2" style={{ fontSize: 14 }}>
              {Math.max(0, deal.target_count - deal.joined_count)} more needed · {timeLeft(deal)}
            </div>
            <Table size="sm" className="mt-3 mb-0">
              <tbody>
                {Object.keys(RES_LABELS).map((k) => (
                  <tr key={k}>
                    <td>{RES_LABELS[k]}</td>
                    <td className="text-end">{r[k] || 0}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
            {!joinedTotal && <p className="text-muted mt-2 mb-0" style={{ fontSize: 13 }}>Nobody has joined yet.</p>}
          </V2Card>
          <V2Card title="Activity" className="mt-3">
            {!deal.activity?.length ? (
              <p className="text-muted mb-0">No activity yet.</p>
            ) : (
              <ul className="list-unstyled mb-0">
                {deal.activity.map((a) => (
                  <li key={a.id} className="mb-2">
                    <div>{ACTIONS[a.action] || a.action}</div>
                    <small className="text-muted">
                      {dateTime(a.created_at)} · <span className="text-capitalize">{a.actor_type}</span>
                    </small>
                  </li>
                ))}
              </ul>
            )}
          </V2Card>
        </Col>
      </Row>

      <Modal isOpen={!!modal} toggle={() => setModal(null)} centered>
        <ModalHeader toggle={() => setModal(null)}>
          {modal === "send-back" ? "Send back to the seller" : modal === "cancel" ? "Cancel this deal?" : "Delete this deal?"}
        </ModalHeader>
        <ModalBody>
          {modal === "send-back" && (
            <Field label="What should the seller change?" name="note" type="textarea" rows="3" value={note} onChange={(_k, v) => setNote(v)} error={errors.note} hint="They see this note in the seller portal." />
          )}
          {modal === "cancel" && (
            <>
              <p>The deal disappears from the app straight away.</p>
              <Field label="Reason (for your records)" name="reason" value={note} onChange={(_k, v) => setNote(v)} />
            </>
          )}
          {modal === "delete" && <p className="mb-0">The deal is removed from the dashboard. This can't be undone.</p>}
        </ModalBody>
        <ModalFooter>
          <Button color="light" className="border" onClick={() => setModal(null)}>
            Keep as is
          </Button>
          {modal === "send-back" && (
            <Button color="warning" disabled={!!busy} onClick={() => run("send-back", () => v2.post(`admin/group-deals/${dealId}/send-back`, { note }), "Sent back to the seller.")}>
              Send back
            </Button>
          )}
          {modal === "cancel" && (
            <Button color="danger" disabled={!!busy} onClick={() => run("cancel", () => v2.post(`admin/group-deals/${dealId}/cancel`, { reason: note }), "Deal cancelled.")}>
              Cancel deal
            </Button>
          )}
          {modal === "delete" && (
            <Button
              color="danger"
              disabled={!!busy}
              onClick={async () => {
                const ok = await run("delete", () => v2.delete(`admin/group-deals/${dealId}`), "Deal deleted.");
                if (ok) router.push(`/${lng}/group-deals`);
              }}
            >
              Delete deal
            </Button>
          )}
        </ModalFooter>
      </Modal>
    </Col>
  );
};

export default DealDetails;
