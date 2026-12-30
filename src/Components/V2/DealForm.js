"use client";
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Col, Label, Row } from "reactstrap";
import { sellerApi, v2 } from "@/Utils/AxiosUtils/apiV2";
import { useProductsByIds } from "./ProductTools";
import { Field, money } from "./V2UI";

// Group deal form, shared by the admin dashboard (picks the seller) and the
// seller portal (always its own store). Products come from the seller's
// assigned products; picking one fills the name, image and prices.

const pad = (n) => String(n).padStart(2, "0");
// ISO → value for <input type="datetime-local"> in the browser's time zone
export const toLocalInput = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
const fromLocalInput = (v) => (v ? new Date(v).toISOString() : null);

const defaultTimes = () => {
  const start = new Date();
  start.setMinutes(0, 0, 0);
  start.setHours(start.getHours() + 1);
  const end = new Date(start.getTime() + 48 * 3600_000);
  return { starts_at: toLocalInput(start.toISOString()), ends_at: toLocalInput(end.toISOString()) };
};

export const emptyDeal = () => ({
  seller_id: "",
  product_id: "",
  title: "",
  subtitle: "",
  image_url: "",
  category: "",
  mrp: "",
  regular_price: "",
  deal_price: "",
  reservation_amount: 1,
  target_count: 50,
  ...defaultTimes(),
  is_hot: false,
  description: "",
  highlights: "",
  delivery_charge: "",
  delivery_eta: "",
  cancellation_policy: "",
});

// Deal from the API → form values
export const dealToForm = (d) => ({
  ...emptyDeal(),
  ...d,
  subtitle: d.subtitle || "",
  image_url: d.image_url || "",
  category: d.category || "",
  description: d.description || "",
  highlights: (d.highlights || []).join("\n"),
  delivery_charge: d.delivery_charge ?? "",
  delivery_eta: d.delivery_eta || "",
  cancellation_policy: d.cancellation_policy || "",
  starts_at: toLocalInput(d.starts_at),
  ends_at: toLocalInput(d.ends_at),
  is_hot: !!d.is_hot,
});

// Form values → API body. With `initial`, only changed fields are sent.
export const formToBody = (values, initial) => {
  const body = {
    seller_id: values.seller_id ? Number(values.seller_id) : undefined,
    product_id: values.product_id ? Number(values.product_id) : undefined,
    title: values.title.trim(),
    subtitle: values.subtitle.trim(),
    image_url: values.image_url.trim(),
    category: values.category.trim(),
    mrp: Number(values.mrp),
    regular_price: Number(values.regular_price),
    deal_price: Number(values.deal_price),
    reservation_amount: Number(values.reservation_amount),
    target_count: Number(values.target_count),
    starts_at: fromLocalInput(values.starts_at),
    ends_at: fromLocalInput(values.ends_at),
    is_hot: !!values.is_hot,
    description: values.description.trim(),
    highlights: values.highlights
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean),
    delivery_charge: values.delivery_charge === "" ? null : Number(values.delivery_charge),
    delivery_eta: values.delivery_eta.trim(),
    cancellation_policy: values.cancellation_policy.trim(),
  };
  if (!initial) return body;
  const before = formToBody(initial);
  return Object.fromEntries(Object.entries(body).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(before[k])));
};

const LOCKED_AFTER_JOIN = ["seller_id", "product_id", "mrp", "regular_price", "deal_price", "reservation_amount", "starts_at"];

const DealForm = ({ values, setValues, errors = {}, mode = "admin", joinedCount = 0, sellerLocked = false }) => {
  const on = (k, v) => setValues((p) => ({ ...p, [k]: v }));
  const locked = (k) => joinedCount > 0 && LOCKED_AFTER_JOIN.includes(k);

  // Sellers to choose from (admin only)
  const sellers = useQuery({
    queryKey: ["v2-sellers-options"],
    enabled: mode === "admin",
    queryFn: async () => (await v2.get("admin/sellers", { params: { status: "active", per_page: 100 } })).data.data,
  });

  // The chosen seller's products
  const productIds = useQuery({
    queryKey: ["v2-deal-form-products", mode, values.seller_id],
    enabled: mode === "seller" || !!values.seller_id,
    queryFn: async () => {
      const res = mode === "admin" ? await v2.get(`admin/sellers/${values.seller_id}/products`, { params: { per_page: 200 } }) : await sellerApi.get("seller/products", { params: { per_page: 200 } });
      return res.data.data.product_ids;
    },
  });
  const products = useProductsByIds(productIds.data || [], { useAdminClient: mode === "admin" });
  const productList = products.data || [];

  const pickProduct = (id) => {
    const p = productList.find((x) => String(x.id) === String(id));
    setValues((prev) => {
      const next = { ...prev, product_id: id };
      if (p && !p.missing) {
        const price = Number(p.price) || "";
        const sale = Number(p.sale_price) || price;
        next.title = p.name || prev.title;
        next.image_url = p.product_thumbnail?.original_url || prev.image_url;
        next.mrp = price;
        next.regular_price = sale;
        next.category = p.categories?.[0]?.name || prev.category;
        if (!prev.deal_price && sale) next.deal_price = Math.round(sale * 0.8);
      }
      return next;
    });
  };

  const preview = useMemo(() => {
    const mrp = Number(values.mrp);
    const alone = Number(values.regular_price);
    const deal = Number(values.deal_price);
    const join = Number(values.reservation_amount) || 1;
    if (!deal || !alone) return null;
    return {
      offAlone: Math.round(((alone - deal) / alone) * 100),
      offMrp: mrp ? Math.round(((mrp - deal) / mrp) * 100) : null,
      balance: Math.max(0, deal - join),
      join,
    };
  }, [values.mrp, values.regular_price, values.deal_price, values.reservation_amount]);

  // When the seller changes, clear a product that isn't theirs
  useEffect(() => {
    if (mode !== "admin" || !productIds.data || !values.product_id) return;
    if (!productIds.data.includes(Number(values.product_id))) setValues((p) => ({ ...p, product_id: "" }));
  }, [productIds.data]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      {joinedCount > 0 && (
        <div className="alert alert-warning">
          {joinedCount} people have joined. The product, prices and start time are locked. You can extend the end time, raise the group size or edit the text.
        </div>
      )}

      <h6 className="mb-3">Product</h6>
      <Row>
        {mode === "admin" && (
          <Col md="6">
            <Field label="Seller" name="seller_id" type="select" value={values.seller_id} onChange={on} error={errors.seller_id} disabled={sellerLocked || locked("seller_id")} required>
              <option value="">Choose a seller</option>
              {(sellers.data || []).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                  {s.city ? ` (${s.city})` : ""}
                </option>
              ))}
            </Field>
          </Col>
        )}
        <Col md={mode === "admin" ? "6" : "12"}>
          <Field
            label="Product"
            name="product_id"
            type="select"
            value={values.product_id}
            onChange={(_k, v) => pickProduct(v)}
            error={errors.product_id}
            disabled={locked("product_id") || (mode === "admin" && !values.seller_id)}
            hint={
              mode === "admin" && values.seller_id && productIds.data?.length === 0
                ? "This seller has no products yet. Assign some on the seller's Products tab."
                : mode === "seller" && productIds.data?.length === 0
                ? "Your store has no products yet. The Labm team adds them for you."
                : "Picking a product fills in the name, image and prices."
            }
            required
          >
            <option value="">{products.isLoading || productIds.isLoading ? "Loading products…" : "Choose a product"}</option>
            {productList.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} (#{p.id})
              </option>
            ))}
          </Field>
        </Col>
        <Col md="8">
          <Field label="Deal title" name="title" value={values.title} onChange={on} error={errors.title} required />
        </Col>
        <Col md="4">
          <Field label="Pack / size" name="subtitle" value={values.subtitle} onChange={on} error={errors.subtitle} placeholder="e.g. 1 unit, 700 g" />
        </Col>
        <Col md="8">
          <Field label="Image URL" name="image_url" value={values.image_url} onChange={on} error={errors.image_url} placeholder="https://…" />
        </Col>
        <Col md="4">
          <Field label="Category" name="category" value={values.category} onChange={on} error={errors.category} hint="Shown as a filter in the app" />
        </Col>
      </Row>

      <h6 className="mt-3 mb-3">Price and group</h6>
      <Row>
        <Col md="3">
          <Field label="MRP (₹)" name="mrp" type="number" min="0" value={values.mrp} onChange={on} error={errors.mrp} disabled={locked("mrp")} required />
        </Col>
        <Col md="3">
          <Field label="Buy-alone price (₹)" name="regular_price" type="number" min="0" value={values.regular_price} onChange={on} error={errors.regular_price} disabled={locked("regular_price")} required />
        </Col>
        <Col md="3">
          <Field label="Group price (₹)" name="deal_price" type="number" min="0" value={values.deal_price} onChange={on} error={errors.deal_price} disabled={locked("deal_price")} required />
        </Col>
        <Col md="3">
          <Field label="Joining amount (₹)" name="reservation_amount" type="number" min="1" value={values.reservation_amount} onChange={on} error={errors.reservation_amount} disabled={locked("reservation_amount")} hint="Paid now; goes back to the wallet if the group doesn't fill" required />
        </Col>
        <Col md="3">
          <Field label="Group size" name="target_count" type="number" min="2" value={values.target_count} onChange={on} error={errors.target_count} hint={joinedCount ? `At least ${joinedCount}` : "People needed to unlock"} required />
        </Col>
        <Col md="4">
          <Field label="Starts" name="starts_at" type="datetime-local" value={values.starts_at} onChange={on} error={errors.starts_at} disabled={locked("starts_at")} required />
        </Col>
        <Col md="5">
          <Field label="Ends" name="ends_at" type="datetime-local" value={values.ends_at} onChange={on} error={errors.ends_at} hint={joinedCount ? "Can only be extended now" : "At most 30 days after the start"} required />
        </Col>
      </Row>
      {preview && preview.offAlone <= 0 && (
        <div className="alert alert-warning py-2">The group price needs to be lower than the buy-alone price, or nobody saves by joining.</div>
      )}
      {preview && preview.offAlone > 0 && (
        <div className="rounded-3 p-3 mb-3" style={{ background: "#F1F5FB", border: "1px solid #DCE3F0" }}>
          <div className="fw-semibold">
            Shoppers pay {money(preview.join)} to join and {money(preview.balance)} when the group fills.
          </div>
          <div className="text-muted" style={{ fontSize: 14 }}>
            That's {preview.offAlone}% less than buying alone{preview.offMrp !== null ? ` and ${preview.offMrp}% off the MRP` : ""}.
          </div>
        </div>
      )}
      {mode === "admin" && (
        <div className="form-check form-switch mb-3">
          <input className="form-check-input" type="checkbox" id="f-is_hot" checked={!!values.is_hot} onChange={(e) => on("is_hot", e.target.checked)} />
          <Label className="form-check-label" for="f-is_hot">
            Hot deal (shown first, with a Hot badge)
          </Label>
        </div>
      )}

      <h6 className="mt-3 mb-3">Details</h6>
      <Field label="Description" name="description" type="textarea" rows="3" value={values.description} onChange={on} error={errors.description} />
      <Field label="Highlights" name="highlights" type="textarea" rows="3" value={values.highlights} onChange={on} error={errors.highlights} hint="One per line, up to 10" />

      <h6 className="mt-3 mb-3">Delivery and cancellation</h6>
      <p className="text-muted" style={{ fontSize: 14 }}>
        Leave empty to use the seller's own delivery charge, delivery time and cancellation policy.
      </p>
      <Row>
        <Col md="4">
          <Field label="Delivery charge (₹)" name="delivery_charge" type="number" min="0" value={values.delivery_charge} onChange={on} error={errors.delivery_charge} />
        </Col>
        <Col md="8">
          <Field label="Delivery time" name="delivery_eta" value={values.delivery_eta} onChange={on} error={errors.delivery_eta} placeholder="e.g. 2–4 days after the group fills" />
        </Col>
      </Row>
      <Field label="Cancellation policy for this deal" name="cancellation_policy" type="textarea" rows="2" value={values.cancellation_policy} onChange={on} error={errors.cancellation_policy} />
    </>
  );
};

export default DealForm;
