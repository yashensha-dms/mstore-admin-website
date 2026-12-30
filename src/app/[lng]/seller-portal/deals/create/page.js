"use client";
import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button } from "reactstrap";
import { sellerApi, v2FieldErrors, v2Message } from "@/Utils/AxiosUtils/apiV2";
import { ToastNotification } from "@/Utils/CustomFunctions/ToastNotification";
import { V2Card } from "@/Components/V2/V2UI";
import DealForm, { emptyDeal, formToBody } from "@/Components/V2/DealForm";
import useSellerMe from "@/Components/V2/useSellerMe";

const SellerCreateDeal = () => {
  const { lng } = useParams();
  const router = useRouter();
  const { data: me } = useSellerMe();
  const [values, setValues] = useState(emptyDeal);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(null);

  if (me && me.user.role !== "owner") return <V2Card title="Create deal">Only the store owner can create deals.</V2Card>;

  const save = async (submit) => {
    setSaving(submit ? "submit" : "draft");
    setErrors({});
    const { seller_id, is_hot, ...body } = formToBody(values);
    try {
      const res = await sellerApi.post("seller/group-deals", { ...body, submit });
      ToastNotification("success", submit ? "Sent to Labm for review." : "Draft saved.");
      router.push(`/${lng}/seller-portal/deals/${res.data.data.id}`);
    } catch (err) {
      setErrors(v2FieldErrors(err));
      ToastNotification("error", v2Message(err));
      setSaving(null);
    }
  };

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        save(true);
      }}
    >
      <V2Card title="Create group deal" subtitle="Labm reviews every deal before it goes live. You'll see any requested changes here.">
        <DealForm values={values} setValues={setValues} errors={errors} mode="seller" />
        <div className="d-flex justify-content-end gap-2 mt-3">
          <Button type="button" color="light" className="border" disabled={!!saving} onClick={() => save(false)}>
            {saving === "draft" ? "Saving…" : "Save as draft"}
          </Button>
          <Button type="submit" color="primary" disabled={!!saving}>
            {saving === "submit" ? "Sending…" : "Send for review"}
          </Button>
        </div>
      </V2Card>
    </form>
  );
};

export default SellerCreateDeal;
