"use client";
import { Col, Row } from "reactstrap";
import { Field } from "./V2UI";

// Store profile and policy fields, shared by the admin seller form and the
// seller portal. `adminOnly` adds the fields only Labm admins may change.
const SellerProfileFields = ({ values, errors = {}, onChange, adminOnly = false }) => (
  <>
    {adminOnly && (
      <>
        <h6 className="mt-2 mb-3">Store</h6>
        <Row>
          <Col md="6">
            <Field label="Store name" name="name" value={values.name} onChange={onChange} error={errors.name} required />
          </Col>
          <Col md="6">
            <Field label="Page address (slug)" name="slug" value={values.slug} onChange={onChange} error={errors.slug} hint="Leave empty to make one from the store name" />
          </Col>
          <Col md="6">
            <Field label="Legal business name" name="legal_name" value={values.legal_name} onChange={onChange} error={errors.legal_name} />
          </Col>
          <Col md="3">
            <Field label="GSTIN" name="gstin" value={values.gstin} onChange={onChange} error={errors.gstin} />
          </Col>
          <Col md="3">
            <Field label="FSSAI licence" name="fssai_number" value={values.fssai_number} onChange={onChange} error={errors.fssai_number} />
          </Col>
          <Col md="4">
            <Field label="Status" name="status" type="select" value={values.status || "active"} onChange={onChange} error={errors.status}>
              <option value="active">Active</option>
              <option value="pending">Pending</option>
              <option value="suspended">Suspended</option>
            </Field>
          </Col>
          <Col md="4" className="d-flex align-items-center">
            <div className="form-check form-switch mt-3">
              <input
                className="form-check-input"
                type="checkbox"
                id="f-is_verified"
                checked={!!values.is_verified}
                onChange={(e) => onChange("is_verified", e.target.checked)}
              />
              <label className="form-check-label" htmlFor="f-is_verified">
                Verified seller (shows the badge in the app)
              </label>
            </div>
          </Col>
          <Col md="4">
            <Field label="Selling since" name="selling_since" type="date" value={values.selling_since ? String(values.selling_since).slice(0, 10) : ""} onChange={onChange} error={errors.selling_since} />
          </Col>
          <Col md="3">
            <Field label="Rating (0–5)" name="rating_avg" type="number" step="0.1" min="0" max="5" value={values.rating_avg} onChange={onChange} error={errors.rating_avg} />
          </Col>
          <Col md="3">
            <Field label="Number of ratings" name="rating_count" type="number" min="0" value={values.rating_count} onChange={onChange} error={errors.rating_count} />
          </Col>
        </Row>
      </>
    )}

    <h6 className="mt-3 mb-3">Profile</h6>
    <Field label="About the store" name="description" type="textarea" rows="3" value={values.description} onChange={onChange} error={errors.description} hint="Shown at the top of the seller page in the app" />
    <Row>
      <Col md="6">
        <Field label="Logo image URL" name="logo_url" value={values.logo_url} onChange={onChange} error={errors.logo_url} placeholder="https://…" />
      </Col>
      <Col md="6">
        <Field label="Cover image URL" name="cover_url" value={values.cover_url} onChange={onChange} error={errors.cover_url} placeholder="https://…" />
      </Col>
      <Col md="4">
        <Field label="City" name="city" value={values.city} onChange={onChange} error={errors.city} />
      </Col>
      <Col md="5">
        <Field label="Address" name="address" value={values.address} onChange={onChange} error={errors.address} />
      </Col>
      <Col md="3">
        <Field label="PIN code" name="pincode" value={values.pincode} onChange={onChange} error={errors.pincode} />
      </Col>
      <Col md="6">
        <Field label="Store phone" name="phone" value={values.phone} onChange={onChange} error={errors.phone} />
      </Col>
      <Col md="6">
        <Field label="Store email" name="email" type="email" value={values.email} onChange={onChange} error={errors.email} />
      </Col>
    </Row>

    <h6 className="mt-3 mb-3">Delivery and returns</h6>
    <Row>
      <Col md="4">
        <Field label="Delivery charge (₹)" name="delivery_charge" type="number" min="0" step="1" value={values.delivery_charge ?? 0} onChange={onChange} error={errors.delivery_charge} hint="Used for deals unless a deal sets its own" />
      </Col>
      <Col md="8">
        <Field label="Delivery time" name="delivery_eta" value={values.delivery_eta} onChange={onChange} error={errors.delivery_eta} placeholder="e.g. 2–4 days after the group fills" />
      </Col>
    </Row>
    <Field label="Cancellation policy" name="cancellation_policy" type="textarea" rows="3" value={values.cancellation_policy} onChange={onChange} error={errors.cancellation_policy} />
    <Field label="Return policy" name="return_policy" type="textarea" rows="3" value={values.return_policy} onChange={onChange} error={errors.return_policy} />
  </>
);

// Seller from the API → form values (dates as YYYY-MM-DD, flags as booleans)
export const toFormValues = (s = {}) => ({
  ...s,
  is_verified: !!s.is_verified,
  selling_since: s.selling_since ? String(s.selling_since).slice(0, 10) : "",
  rating_avg: s.rating_avg ?? "",
  rating_count: s.rating_count ?? 0,
  delivery_charge: s.delivery_charge ?? 0,
});

// Only send fields that changed, with numbers as numbers
export const changedFields = (initial, values, keys) => {
  const out = {};
  keys.forEach((k) => {
    const a = initial?.[k] ?? "";
    const b = values?.[k] ?? "";
    if (typeof b === "boolean" ? !!a !== b : String(a) !== String(b)) out[k] = typeof b === "string" ? b.trim() : b;
  });
  ["delivery_charge", "rating_avg", "rating_count"].forEach((k) => {
    if (k in out) out[k] = out[k] === "" ? (k === "rating_avg" ? null : 0) : Number(out[k]);
  });
  return out;
};

export const PROFILE_KEYS = ["description", "logo_url", "cover_url", "city", "address", "pincode", "phone", "email", "delivery_charge", "delivery_eta", "cancellation_policy", "return_policy"];
export const ADMIN_KEYS = [...PROFILE_KEYS, "name", "slug", "legal_name", "gstin", "fssai_number", "status", "is_verified", "selling_since", "rating_avg", "rating_count"];

export default SellerProfileFields;
