"use client";
import { useState } from "react";
import Cookies from "js-cookie";
import { useParams, useRouter } from "next/navigation";
import { Button } from "reactstrap";
import { SELLER_COOKIE, sellerApi, v2Message } from "@/Utils/AxiosUtils/apiV2";
import { Field } from "@/Components/V2/V2UI";

const SellerLogin = () => {
  const { lng } = useParams();
  const router = useRouter();
  const [values, setValues] = useState({ login: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!values.login.trim() || !values.password) return setError("Enter your mobile number or email, and your password.");
    setBusy(true);
    setError("");
    try {
      const res = await sellerApi.post("seller/auth/login", values);
      Cookies.set(SELLER_COOKIE, res.data.data.token, { expires: 7, sameSite: "strict", secure: window.location.protocol === "https:" });
      router.replace(`/${lng}/seller-portal`);
    } catch (err) {
      setError(v2Message(err, "Couldn't sign in. Try again."));
      setBusy(false);
    }
  };

  return (
    <div className="d-flex align-items-center justify-content-center px-3" style={{ minHeight: "100vh", background: "#0B2253" }}>
      <form onSubmit={submit} noValidate className="bg-white rounded-4 p-4 p-md-5 w-100" style={{ maxWidth: 420 }}>
        <div className="mb-4">
          <div className="text-muted" style={{ fontSize: 14 }}>Labm</div>
          <h3 className="fw-bold mb-1">Seller portal</h3>
          <p className="text-muted mb-0">Sign in to manage your store.</p>
        </div>
        {error && (
          <div className="alert alert-danger py-2" role="alert">
            {error}
          </div>
        )}
        <Field label="Mobile number or email" name="login" value={values.login} onChange={(k, v) => setValues((p) => ({ ...p, [k]: v }))} autoComplete="username" required />
        <Field label="Password" name="password" type="password" value={values.password} onChange={(k, v) => setValues((p) => ({ ...p, [k]: v }))} autoComplete="current-password" required />
        <Button type="submit" color="primary" className="w-100 mt-2" disabled={busy} style={{ background: "#00AEEF", borderColor: "#00AEEF", color: "#001A33", fontWeight: 700 }}>
          {busy ? "Signing in…" : "Sign in"}
        </Button>
        <p className="text-muted mt-3 mb-0" style={{ fontSize: 13 }}>
          Forgot your password? Ask your store owner, or contact Labm at support@labm.in.
        </p>
      </form>
    </div>
  );
};

export default SellerLogin;
