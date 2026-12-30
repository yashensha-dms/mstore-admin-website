"use client";
import { useState } from "react";
import Cookies from "js-cookie";
import { useParams, useRouter } from "next/navigation";
import { Button, Col, Row } from "reactstrap";
import { SELLER_COOKIE, sellerApi, v2FieldErrors, v2Message } from "@/Utils/AxiosUtils/apiV2";
import { ToastNotification } from "@/Utils/CustomFunctions/ToastNotification";
import { Field, V2Card } from "@/Components/V2/V2UI";

const ChangePassword = () => {
  const { lng } = useParams();
  const router = useRouter();
  const [values, setValues] = useState({ current_password: "", new_password: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const on = (k, v) => setValues((p) => ({ ...p, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    if (values.new_password !== values.confirm) return setErrors({ confirm: "The two new passwords don't match." });
    setBusy(true);
    setErrors({});
    try {
      await sellerApi.post("seller/me/password", { current_password: values.current_password, new_password: values.new_password });
      ToastNotification("success", "Password changed. Sign in with your new password.");
      Cookies.remove(SELLER_COOKIE);
      router.replace(`/${lng}/seller-portal/login`);
    } catch (err) {
      setErrors(v2FieldErrors(err));
      ToastNotification("error", v2Message(err));
      setBusy(false);
    }
  };

  return (
    <Row>
      <Col lg="6">
        <form onSubmit={submit} noValidate>
          <V2Card title="Change password" subtitle="You'll be signed out on every device and need to sign in again.">
            <Field label="Current password" name="current_password" type="password" value={values.current_password} onChange={on} error={errors.current_password} autoComplete="current-password" required />
            <Field label="New password" name="new_password" type="password" value={values.new_password} onChange={on} error={errors.new_password} hint="At least 8 characters" autoComplete="new-password" required />
            <Field label="New password again" name="confirm" type="password" value={values.confirm} onChange={on} error={errors.confirm} autoComplete="new-password" required />
            <Button type="submit" color="primary" disabled={busy}>
              {busy ? "Changing…" : "Change password"}
            </Button>
          </V2Card>
        </form>
      </Col>
    </Row>
  );
};

export default ChangePassword;
