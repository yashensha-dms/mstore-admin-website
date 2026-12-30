"use client";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button, Input, Table } from "reactstrap";
import request from "@/Utils/AxiosUtils";
import { product } from "@/Utils/AxiosUtils/API";
import { catalogue } from "@/Utils/AxiosUtils/apiV2";
import { money, Loading, Empty } from "./V2UI";

// Products live in the Laravel catalogue; apiv2 only stores which seller owns
// which product id. These helpers load product details by id and search the
// catalogue so admins can pick products.

const thumb = (p) => p?.product_thumbnail?.original_url || p?.product_galleries?.[0]?.original_url || null;

// Loads products by id. `useAdminClient` uses the admin's store-scoped client;
// the seller portal uses the public catalogue.
export function useProductsByIds(ids, { useAdminClient = true } = {}) {
  const key = (ids || []).join(",");
  return useQuery({
    queryKey: ["v2-products-by-ids", key, useAdminClient],
    enabled: !!key,
    queryFn: async () => {
      const params = { ids: key, paginate: ids.length };
      const res = useAdminClient ? await request({ url: product, params }) : await catalogue.get("product", { params });
      if (res instanceof Error || res?.response?.status >= 400) throw res;
      const list = res?.data?.data?.data || res?.data?.data || [];
      const byId = Object.fromEntries((Array.isArray(list) ? list : []).map((p) => [Number(p.id), p]));
      return ids.map((id) => byId[id] || { id, name: `Product #${id}`, missing: true });
    },
  });
}

export const ProductRow = ({ p, action }) => (
  <tr>
    <td style={{ width: 56 }}>
      {thumb(p) ? (
        <img src={thumb(p)} alt="" width="40" height="40" style={{ objectFit: "contain", borderRadius: 6 }} />
      ) : (
        <div style={{ width: 40, height: 40, borderRadius: 6, background: "#f1f3f6" }} />
      )}
    </td>
    <td>
      <div className="fw-semibold">{p.name}</div>
      <small className="text-muted">
        #{p.id}
        {p.sku ? ` · SKU ${p.sku}` : ""}
        {p.missing ? " · not found in the catalogue" : ""}
      </small>
    </td>
    <td className="text-nowrap">{p.missing ? "—" : money(p.sale_price ?? p.price)}</td>
    <td className="text-end">{action}</td>
  </tr>
);

// Search the catalogue and tick products to assign
export const ProductPicker = ({ onAssign, busy, excludeIds = [] }) => {
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");
  const [picked, setPicked] = useState([]);

  useEffect(() => {
    const t = setTimeout(() => setTerm(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["v2-product-search", term],
    enabled: term.length >= 2,
    queryFn: async () => {
      const res = await request({ url: product, params: { search: term, paginate: 20, page: 1 } });
      if (res instanceof Error || res?.response?.status >= 400) throw res;
      return res?.data?.data || [];
    },
  });

  const toggle = (id) => setPicked((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  const results = (data || []).filter((p) => !excludeIds.includes(Number(p.id)));

  return (
    <div className="border rounded p-3 mb-3">
      <div className="d-flex gap-2 mb-2">
        <Input placeholder="Search the catalogue by product name or SKU" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search products" />
        <Button color="primary" disabled={!picked.length || busy} onClick={() => onAssign(picked, () => setPicked([]))} className="text-nowrap">
          {busy ? "Assigning…" : picked.length ? `Assign ${picked.length} ${picked.length === 1 ? "product" : "products"}` : "Assign products"}
        </Button>
      </div>
      {term.length < 2 ? (
        <small className="text-muted">Type at least 2 letters to search.</small>
      ) : isLoading ? (
        <Loading label="Searching…" />
      ) : isError ? (
        <small className="text-danger">Couldn't search the catalogue. Try again.</small>
      ) : results.length === 0 ? (
        (data || []).length ? (
          <small className="text-muted">Every product matching "{term}" is already assigned to this seller.</small>
        ) : (
          <Empty title="No products found">Try another name, or check the store selected at the top.</Empty>
        )
      ) : (
        <div style={{ maxHeight: 320, overflowY: "auto" }}>
          <Table size="sm" className="align-middle mb-0">
            <tbody>
              {results.map((p) => (
                <ProductRow
                  key={p.id}
                  p={p}
                  action={<Input type="checkbox" checked={picked.includes(Number(p.id))} onChange={() => toggle(Number(p.id))} aria-label={`Select ${p.name}`} />}
                />
              ))}
            </tbody>
          </Table>
        </div>
      )}
    </div>
  );
};
