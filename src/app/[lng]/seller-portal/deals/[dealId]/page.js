"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Table } from "reactstrap";
import { sellerApi, v2FieldErrors, v2Message } from "@/Utils/AxiosUtils/apiV2";
import { ToastNotification } from "@/Utils/CustomFunctions/ToastNotification";
import { ErrorBox, Loading, V2Card, dateTime, money } from "@/Components/V2/V2UI";
import { DealStatus, JoinProgress, timeLeft } from "@/Components/V2/DealBits";
import DealForm, { dealToForm, formToBody } from "@/Components/V2/DealForm";
import useSellerMe from "@/Components/V2/useSellerMe";

const SellerDeal = () => {
  const { lng, dealId } = useParams();
  const router = useRouter();
  const qc = useQueryClient();
  const { data: me } = useSellerMe();
  const isOwner = me?.user?.role === "owner";
  const { data: deal, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["seller-deal", dealId],
    queryFn: async () => (await sellerApi.get(`seller/group-deals/${dealId}`)).data.data,
  });
  const [values, setValues] = useState(null);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(null);
  useEffect(() => {
    if (deal) setValues(dealToForm(deal));
  }, [deal]);

  if (isLoading || (!values && !isError)) return <Loading />;
  if (isError) return <ErrorBox message={v2Message(error)} onRetry={refetch} />;

  const editable = isOwner && ["draft", "pending_review"].includes(deal.status);
  const run = async (key, fn, success, after) => {
    setBusy(key);
    setErrors({});
    try {
      await fn();
      ToastNotification("success", success);
      qc.invalidateQueries({ queryKey: ["seller-deal", dealId] });
      qc.invalidateQueries({ queryKey: ["seller-deals"] });
      after && after();
      return true;
    } catch (err) {
      setErrors(v2FieldErrors(err));
      ToastNotification("error", v2Message(err));
      return false;
    } finally {
      setBusy(null);
    }
  };
  const changes = () => {
    const { seller_id, is_hot, ...body } = formToBody(values, dealToForm(deal));
    return body;
  };
  const save = () => {
    const body = changes();
    if (!Object.keys(body).length) return ToastNotification("info", "No changes to save.");
    return run("save", () => sellerApi.patch(`seller/group-deals/${dealId}`, body), "Saved.");
  };
  const submit = async () => {
    const body = changes();
    if (Object.keys(body).length && !(await run("submit", () => sellerApi.patch(`seller/group-deals/${dealId}`, body), "Saved."))) return;
    run("submit", () => sellerApi.post(`seller/group-deals/${dealId}/submit`), "Sent to Labm for review.");
  };

  return (
    <>
      {deal.status === "draft" && deal.review_note && (
        <div className="alert alert-warning">
          <strong>Labm asked for changes:</strong> {deal.review_note}
        </div>
      )}
      {deal.status === "pending_review" && <div className="alert alert-info">Waiting for Labm to review (sent {dateTime(deal.submitted_at)}). You can still make changes, or take it back.</div>}

      <V2Card
        title={
          <span className="d-inline-flex align-items-center gap-2">
            {deal.title} <DealStatus status={deal.effective_status} />
          </span>
        }
        subtitle={`#${deal.id} · ${timeLeft(deal)}`}
        actions={
          <Link href={`/${lng}/seller-portal/deals`} className="btn btn-light border">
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
            <DealForm values={values} setValues={setValues} errors={errors} mode="seller" />
            <div className="d-flex flex-wrap justify-content-end gap-2 mt-3">
              <Button
                type="button"
                color="danger"
                outline
                disabled={!!busy}
                onClick={() => run("delete", () => sellerApi.delete(`seller/group-deals/${dealId}`), "Deal deleted.", () => router.push(`/${lng}/seller-portal/deals`))}
              >
                Delete
              </Button>
              {deal.status === "pending_review" && (
                <Button type="button" color="light" className="border" disabled={!!busy} onClick={() => run("withdraw", () => sellerApi.post(`seller/group-deals/${dealId}/withdraw`), "Taken back. It's a draft again.")}>
                  Take back
                </Button>
              )}
              <Button type="submit" color="light" className="border" disabled={!!busy}>
                {busy === "save" ? "Saving…" : "Save"}
              </Button>
              {deal.status === "draft" && (
                <Button type="button" color="primary" disabled={!!busy} onClick={submit}>
                  {busy === "submit" ? "Sending…" : "Send for review"}
                </Button>
              )}
            </div>
          </form>
        ) : (
          <>
            {isOwner && ["upcoming", "live"].includes(deal.status) && <p className="text-muted">This deal is live. To change it, contact the Labm team at support@labm.in.</p>}
            <JoinProgress joined={deal.joined_count} target={deal.target_count} />
            <Table className="mt-3 mb-0">
              <tbody>
                <tr><th style={{ width: 220 }}>Group price</th><td>{money(deal.deal_price)} (buy alone {money(deal.regular_price)}, MRP {money(deal.mrp)})</td></tr>
                <tr><th>Joining amount</th><td>{money(deal.reservation_amount)}</td></tr>
                <tr><th>Runs</th><td>{dateTime(deal.starts_at)} to {dateTime(deal.ends_at)}</td></tr>
                <tr><th>Delivery charge</th><td>{deal.delivery_charge === null ? "Your store's default" : money(deal.delivery_charge)}</td></tr>
              </tbody>
            </Table>
          </>
        )}
      </V2Card>
    </>
  );
};

export default SellerDeal;
