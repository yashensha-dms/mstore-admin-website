"use client";
import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button, Col, Row } from "reactstrap";
import { v2, v2FieldErrors, v2Message } from "@/Utils/AxiosUtils/apiV2";
import { ToastNotification } from "@/Utils/CustomFunctions/ToastNotification";
import { Field, V2Card } from "@/Components/V2/V2UI";
import SellerProfileFields, { ADMIN_KEYS, changedFields, toFormValues } from "@/Components/V2/SellerProfileFields";

const EMPTY = toFormValues({ status: "active", delivery_charge: 0 });

const CreateSeller = () => {
  const { lng } = useParams();
  const router = useRouter();
  const [values, setValues] = useState(EMPTY);
  const [owner, setOwner] = useState({ name: "", phone: "", email: "", password: "" });
  const [withOwner, setWithOwner] = useState(true);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const onChange = (k, v) => setValues((p) => ({ ...p, [k]: v }));
  const onOwner = (k, v) => setOwner((p) => ({ ...p, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    const body = changedFields({}, values, ADMIN_KEYS);
    body.name = (values.name || "").trim();
    if (withOwner) body.owner = owner;
    try {
      const res = await v2.post("admin/sellers", body);
      ToastNotification("success", `${res.data.data.name} added.`);
      router.push(`/${lng}/sellers/${res.data.data.id}`);
    } catch (err) {
      setErrors(v2FieldErrors(err));
      ToastNotification("error", v2Message(err));
      setSaving(false);
    }
  };

  const ownerErr = (k) => errors[`owner.${k}`];

  return (
    <Row>
      <Col xxl="9" xl="11" className="m-auto">
        <form onSubmit={submit} noValidate>
          <V2Card title="Add seller" subtitle="Create the store, then assign its products from the seller's page.">
            <SellerProfileFields values={values} errors={errors} onChange={onChange} adminOnly />

            <h6 className="mt-4 mb-2">Seller portal login</h6>
            <div className="form-check mb-3">
              <input className="form-check-input" type="checkbox" id="with-owner" checked={withOwner} onChange={(e) => setWithOwner(e.target.checked)} />
              <label className="form-check-label" htmlFor="with-owner">
                Create the owner's login now (they sign in at the seller portal with this mobile number and password)
              </label>
            </div>
            {withOwner && (
              <Row>
                <Col md="6">
                  <Field id="owner-name" label="Owner name" name="name" value={owner.name} onChange={onOwner} error={ownerErr("name")} required />
                </Col>
                <Col md="6">
                  <Field id="owner-phone" label="Mobile number" name="phone" value={owner.phone} onChange={onOwner} error={ownerErr("phone")} required placeholder="98765 43210" inputMode="numeric" />
                </Col>
                <Col md="6">
                  <Field id="owner-email" label="Email" name="email" type="email" value={owner.email} onChange={onOwner} error={ownerErr("email")} hint="Optional. They can also sign in with it." />
                </Col>
                <Col md="6">
                  <Field id="owner-password" label="Password" name="password" type="text" value={owner.password} onChange={onOwner} error={ownerErr("password")} required hint="At least 8 characters. Share it with the owner privately." autoComplete="new-password" />
                </Col>
              </Row>
            )}

            <div className="d-flex justify-content-end gap-2 mt-3">
              <Button type="button" color="light" className="border" onClick={() => router.push(`/${lng}/sellers`)}>
                Cancel
              </Button>
              <Button type="submit" color="primary" disabled={saving}>
                {saving ? "Adding…" : "Add seller"}
              </Button>
            </div>
          </V2Card>
        </form>
      </Col>
    </Row>
  );
};

export default CreateSeller;
