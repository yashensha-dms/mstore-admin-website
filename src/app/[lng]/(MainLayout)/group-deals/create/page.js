"use client";
import { useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Button, Col, Row } from "reactstrap";
import { v2, v2FieldErrors, v2Message } from "@/Utils/AxiosUtils/apiV2";
import { ToastNotification } from "@/Utils/CustomFunctions/ToastNotification";
import { V2Card } from "@/Components/V2/V2UI";
import DealForm, { emptyDeal, formToBody } from "@/Components/V2/DealForm";

const CreateDeal = () => {
  const { lng } = useParams();
  const router = useRouter();
  const search = useSearchParams();
  const [values, setValues] = useState(() => ({ ...emptyDeal(), seller_id: search.get("seller") || "" }));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(null);

  const save = async (publish) => {
    setSaving(publish ? "publish" : "draft");
    setErrors({});
    try {
      const res = await v2.post("admin/group-deals", { ...formToBody(values), publish });
      ToastNotification("success", publish ? "Deal published." : "Draft saved.");
      router.push(`/${lng}/group-deals/${res.data.data.id}`);
    } catch (err) {
      setErrors(v2FieldErrors(err));
      ToastNotification("error", v2Message(err));
      setSaving(null);
    }
  };

  return (
    <Row>
      <Col xxl="9" xl="11" className="m-auto">
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            save(true);
          }}
        >
          <V2Card title="Create group deal" subtitle="Pick the seller and one of their products, then set the group price, group size and timer.">
            <DealForm values={values} setValues={setValues} errors={errors} mode="admin" />
            <div className="d-flex justify-content-end gap-2 mt-3">
              <Button type="button" color="light" className="border" disabled={!!saving} onClick={() => save(false)}>
                {saving === "draft" ? "Saving…" : "Save as draft"}
              </Button>
              <Button type="submit" color="primary" disabled={!!saving}>
                {saving === "publish" ? "Publishing…" : "Publish deal"}
              </Button>
            </div>
          </V2Card>
        </form>
      </Col>
    </Row>
  );
};

export default CreateDeal;
