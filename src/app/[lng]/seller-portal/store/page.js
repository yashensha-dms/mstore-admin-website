"use client";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "reactstrap";
import { sellerApi, v2FieldErrors, v2Message } from "@/Utils/AxiosUtils/apiV2";
import { ToastNotification } from "@/Utils/CustomFunctions/ToastNotification";
import { ErrorBox, Loading, V2Card } from "@/Components/V2/V2UI";
import SellerProfileFields, { PROFILE_KEYS, changedFields, toFormValues } from "@/Components/V2/SellerProfileFields";
import useSellerMe from "@/Components/V2/useSellerMe";

const StoreProfile = () => {
  const qc = useQueryClient();
  const { data: me } = useSellerMe();
  const isOwner = me?.user?.role === "owner";
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["seller-store"],
    queryFn: async () => (await sellerApi.get("seller/store")).data.data,
  });
  const [values, setValues] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (data) setValues(toFormValues(data));
  }, [data]);

  if (isLoading || !values) return isError ? <ErrorBox message={v2Message(error)} onRetry={refetch} /> : <Loading />;

  const save = async (e) => {
    e.preventDefault();
    const body = changedFields(toFormValues(data), values, PROFILE_KEYS);
    if (!Object.keys(body).length) return ToastNotification("info", "No changes to save.");
    setSaving(true);
    setErrors({});
    try {
      await sellerApi.patch("seller/store", body);
      ToastNotification("success", "Store profile saved.");
      qc.invalidateQueries({ queryKey: ["seller-store"] });
    } catch (err) {
      setErrors(v2FieldErrors(err));
      ToastNotification("error", v2Message(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} noValidate>
      <V2Card
        title="Store profile"
        subtitle={
          isOwner
            ? "Shown on your store page in the Labm app. Your store name, GSTIN and verified badge are managed by Labm."
            : "Only the store owner can change these details."
        }
      >
        <fieldset disabled={!isOwner}>
          <SellerProfileFields values={values} errors={errors} onChange={(k, v) => setValues((p) => ({ ...p, [k]: v }))} />
        </fieldset>
        {isOwner && (
          <div className="d-flex justify-content-end">
            <Button type="submit" color="primary" disabled={saving}>
              {saving ? "Saving…" : "Save changes"}
            </Button>
          </div>
        )}
      </V2Card>
    </form>
  );
};

export default StoreProfile;
