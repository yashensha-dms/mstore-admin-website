"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Col, Modal, ModalBody, ModalFooter, ModalHeader, Row, Table } from "reactstrap";
import { v2, v2FieldErrors, v2Message } from "@/Utils/AxiosUtils/apiV2";
import { ToastNotification } from "@/Utils/CustomFunctions/ToastNotification";
import { Empty, ErrorBox, Field, Loading, Pager, StatusBadge, Tabs, V2Card, dateTime } from "@/Components/V2/V2UI";
import SellerProfileFields, { ADMIN_KEYS, changedFields, toFormValues } from "@/Components/V2/SellerProfileFields";
import { ProductPicker, ProductRow, useProductsByIds } from "@/Components/V2/ProductTools";

const SellerDetails = () => {
  const { lng, sellerId } = useParams();
  const router = useRouter();
  const qc = useQueryClient();
  const [tab, setTab] = useState("profile");
  const [confirm, setConfirm] = useState(null); // { title, body, action, danger }

  const { data: seller, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["v2-seller", sellerId],
    queryFn: async () => (await v2.get(`admin/sellers/${sellerId}`)).data.data,
  });

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["v2-seller", sellerId] });
    qc.invalidateQueries({ queryKey: ["v2-sellers"] });
  };

  const setStatus = useMutation({
    mutationFn: (status) => v2.patch(`admin/sellers/${sellerId}`, { status }),
    onSuccess: (_r, status) => {
      ToastNotification("success", status === "suspended" ? "Seller suspended. Their logins were signed out." : "Seller is active again.");
      refresh();
    },
    onError: (e) => ToastNotification("error", v2Message(e)),
  });

  const remove = useMutation({
    mutationFn: () => v2.delete(`admin/sellers/${sellerId}`),
    onSuccess: () => {
      ToastNotification("success", "Seller deleted.");
      qc.invalidateQueries({ queryKey: ["v2-sellers"] });
      router.push(`/${lng}/sellers`);
    },
    onError: (e) => ToastNotification("error", v2Message(e)),
  });

  if (isLoading) return <Loading />;
  if (isError) return <ErrorBox message={v2Message(error)} onRetry={refetch} />;

  const suspended = seller.status === "suspended";

  return (
    <Col sm="12">
      <V2Card
        title={
          <span className="d-inline-flex align-items-center gap-2">
            {seller.name} <StatusBadge value={seller.status} />
            {seller.is_verified ? <span className="badge bg-info-subtle text-info border">Verified</span> : null}
          </span>
        }
        subtitle={`/${seller.slug} · ${seller.product_count} products · ${seller.users.length} logins`}
        actions={
          <>
            <Link href={`/${lng}/sellers`} className="btn btn-light border">
              All sellers
            </Link>
            {!suspended && (
              <Link href={`/${lng}/group-deals/create?seller=${seller.id}`} className="btn btn-primary">
                Create deal
              </Link>
            )}
            <Button
              color={suspended ? "success" : "warning"}
              outline
              disabled={setStatus.isLoading}
              onClick={() =>
                suspended
                  ? setStatus.mutate("active")
                  : setConfirm({
                      title: `Suspend ${seller.name}?`,
                      body: "Their page and products disappear from the app, and everyone on their team is signed out of the seller portal. You can make them active again at any time.",
                      action: () => setStatus.mutate("suspended"),
                      label: "Suspend seller",
                      danger: true,
                    })
              }
            >
              {suspended ? "Make active" : "Suspend"}
            </Button>
            <Button
              color="danger"
              outline
              onClick={() =>
                setConfirm({
                  title: `Delete ${seller.name}?`,
                  body: "This removes the seller, disables their logins and unassigns their products. Sellers with upcoming or live group deals can't be deleted.",
                  action: () => remove.mutate(),
                  label: "Delete seller",
                  danger: true,
                })
              }
            >
              Delete
            </Button>
          </>
        }
      >
        <Tabs
          value={tab}
          onChange={setTab}
          items={[
            { value: "profile", label: "Profile" },
            { value: "logins", label: "Logins", count: seller.users.length },
            { value: "products", label: "Products", count: seller.product_count },
            { value: "activity", label: "Activity" },
          ]}
        />
        {tab === "profile" && <ProfileTab seller={seller} onSaved={refresh} />}
        {tab === "logins" && <LoginsTab seller={seller} onChanged={refresh} />}
        {tab === "products" && <ProductsTab sellerId={sellerId} onChanged={refresh} />}
        {tab === "activity" && <ActivityTab items={seller.activity} />}
      </V2Card>

      <Modal isOpen={!!confirm} toggle={() => setConfirm(null)} centered>
        <ModalHeader toggle={() => setConfirm(null)}>{confirm?.title}</ModalHeader>
        <ModalBody>{confirm?.body}</ModalBody>
        <ModalFooter>
          <Button color="light" className="border" onClick={() => setConfirm(null)}>
            Keep as is
          </Button>
          <Button
            color={confirm?.danger ? "danger" : "primary"}
            onClick={() => {
              confirm.action();
              setConfirm(null);
            }}
          >
            {confirm?.label}
          </Button>
        </ModalFooter>
      </Modal>
    </Col>
  );
};

const ProfileTab = ({ seller, onSaved }) => {
  const initial = toFormValues(seller);
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  useEffect(() => setValues(toFormValues(seller)), [seller]);

  const save = async (e) => {
    e.preventDefault();
    const body = changedFields(initial, values, ADMIN_KEYS);
    if (!Object.keys(body).length) return ToastNotification("info", "No changes to save.");
    setSaving(true);
    setErrors({});
    try {
      await v2.patch(`admin/sellers/${seller.id}`, body);
      ToastNotification("success", "Seller saved.");
      onSaved();
    } catch (err) {
      setErrors(v2FieldErrors(err));
      ToastNotification("error", v2Message(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} noValidate>
      <SellerProfileFields values={values} errors={errors} onChange={(k, v) => setValues((p) => ({ ...p, [k]: v }))} adminOnly />
      <div className="d-flex justify-content-end">
        <Button type="submit" color="primary" disabled={saving}>
          {saving ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </form>
  );
};

const LoginsTab = ({ seller, onChanged }) => {
  const [form, setForm] = useState(null); // null | { mode: 'add' } | { mode: 'reset', user }
  const [values, setValues] = useState({});
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const open = (f) => {
    setForm(f);
    setValues(f.mode === "add" ? { name: "", phone: "", email: "", password: "", role: "staff" } : { password: "" });
    setErrors({});
  };

  const submit = async () => {
    setBusy(true);
    setErrors({});
    try {
      if (form.mode === "add") {
        await v2.post(`admin/sellers/${seller.id}/users`, values);
        ToastNotification("success", "Login added.");
      } else {
        await v2.patch(`admin/seller-users/${form.user.id}`, { password: values.password });
        ToastNotification("success", `New password set for ${form.user.name}. They were signed out everywhere.`);
      }
      setForm(null);
      onChanged();
    } catch (err) {
      setErrors(v2FieldErrors(err));
      ToastNotification("error", v2Message(err));
    } finally {
      setBusy(false);
    }
  };

  const toggleStatus = async (u) => {
    try {
      await v2.patch(`admin/seller-users/${u.id}`, { status: u.status === "active" ? "disabled" : "active" });
      ToastNotification("success", u.status === "active" ? `${u.name} can no longer sign in.` : `${u.name} can sign in again.`);
      onChanged();
    } catch (err) {
      ToastNotification("error", v2Message(err));
    }
  };

  const on = (k, v) => setValues((p) => ({ ...p, [k]: v }));

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-2">
        <p className="text-muted mb-0">These people sign in to the seller portal with their mobile number (or email) and password.</p>
        <Button color="primary" onClick={() => open({ mode: "add" })}>
          Add login
        </Button>
      </div>
      {!seller.users.length ? (
        <Empty title="No logins yet">Add the owner's login so they can manage the store.</Empty>
      ) : (
        <div className="table-responsive border-table">
          <Table className="theme-table align-middle mb-0">
            <thead>
              <tr>
                <th>Name</th>
                <th>Mobile</th>
                <th>Email</th>
                <th>Role</th>
                <th>Last sign-in</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {seller.users.map((u) => (
                <tr key={u.id}>
                  <td className="fw-semibold">{u.name}</td>
                  <td>{u.phone}</td>
                  <td>{u.email || "—"}</td>
                  <td>
                    <StatusBadge value={u.role} />
                  </td>
                  <td>{dateTime(u.last_login_at)}</td>
                  <td>
                    <StatusBadge value={u.status} />
                  </td>
                  <td className="text-end text-nowrap">
                    <Button size="sm" color="light" className="border me-2" onClick={() => open({ mode: "reset", user: u })}>
                      Set new password
                    </Button>
                    <Button size="sm" color={u.status === "active" ? "danger" : "success"} outline onClick={() => toggleStatus(u)}>
                      {u.status === "active" ? "Disable" : "Enable"}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
      )}

      <Modal isOpen={!!form} toggle={() => setForm(null)} centered>
        <ModalHeader toggle={() => setForm(null)}>{form?.mode === "add" ? "Add a login" : `New password for ${form?.user?.name}`}</ModalHeader>
        <ModalBody>
          {form?.mode === "add" ? (
            <Row>
              <Col md="12">
                <Field label="Name" name="name" value={values.name} onChange={on} error={errors.name} required />
              </Col>
              <Col md="6">
                <Field label="Mobile number" name="phone" value={values.phone} onChange={on} error={errors.phone} required inputMode="numeric" />
              </Col>
              <Col md="6">
                <Field label="Email" name="email" type="email" value={values.email} onChange={on} error={errors.email} />
              </Col>
              <Col md="6">
                <Field label="Role" name="role" type="select" value={values.role} onChange={on} error={errors.role}>
                  <option value="owner">Owner (can edit the store and add staff)</option>
                  <option value="staff">Staff (view only)</option>
                </Field>
              </Col>
              <Col md="6">
                <Field label="Password" name="password" value={values.password} onChange={on} error={errors.password} required hint="At least 8 characters" autoComplete="new-password" />
              </Col>
            </Row>
          ) : (
            <Field label="New password" name="password" value={values.password} onChange={on} error={errors.password} required hint="At least 8 characters. They'll be signed out on every device." autoComplete="new-password" />
          )}
        </ModalBody>
        <ModalFooter>
          <Button color="light" className="border" onClick={() => setForm(null)}>
            Cancel
          </Button>
          <Button color="primary" disabled={busy} onClick={submit}>
            {busy ? "Saving…" : form?.mode === "add" ? "Add login" : "Set password"}
          </Button>
        </ModalFooter>
      </Modal>
    </>
  );
};

const ProductsTab = ({ sellerId, onChanged }) => {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [conflictInfo, setConflictInfo] = useState(null);
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["v2-seller-products", sellerId, page],
    keepPreviousData: true,
    queryFn: async () => (await v2.get(`admin/sellers/${sellerId}/products`, { params: { page, per_page: 25 } })).data,
  });
  const ids = data?.data?.product_ids || [];
  const products = useProductsByIds(ids);

  const reload = () => {
    qc.invalidateQueries({ queryKey: ["v2-seller-products", sellerId] });
    onChanged();
  };

  const assign = useMutation({
    mutationFn: ({ ids: productIds, move }) => v2.post(`admin/sellers/${sellerId}/products`, { product_ids: productIds, move }),
    onSuccess: (res) => {
      const r = res.data.data;
      ToastNotification("success", `${r.added + r.moved} product(s) assigned${r.moved ? `, ${r.moved} moved from another seller` : ""}.`);
      setConflictInfo(null);
      reload();
    },
    onError: (e, vars) => {
      if (e?.response?.status === 409 && e.response.data?.error?.details?.taken) {
        setConflictInfo({ ids: vars.ids, taken: e.response.data.error.details.taken, done: vars.done });
      } else ToastNotification("error", v2Message(e));
    },
  });

  const unassign = async (productId) => {
    try {
      await v2.delete(`admin/sellers/${sellerId}/products/${productId}`);
      ToastNotification("success", "Product removed from this seller.");
      reload();
    } catch (e) {
      ToastNotification("error", v2Message(e));
    }
  };

  return (
    <>
      <p className="text-muted">Products come from the catalogue. Assigning a product shows this seller's name on it in the app and lists it on the seller's page.</p>
      <ProductPicker
        busy={assign.isLoading}
        excludeIds={ids}
        onAssign={(picked, done) => assign.mutate({ ids: picked, move: false, done }, { onSuccess: done })}
      />
      {isLoading ? (
        <Loading />
      ) : isError ? (
        <ErrorBox message={v2Message(error)} onRetry={refetch} />
      ) : !ids.length ? (
        <Empty title="No products yet">Search the catalogue above to assign this seller's products.</Empty>
      ) : products.isLoading ? (
        <Loading label="Loading product details…" />
      ) : (
        <>
          <div className="table-responsive border-table">
            <Table className="theme-table align-middle mb-0">
              <tbody>
                {(products.data || ids.map((id) => ({ id, name: `Product #${id}` }))).map((p) => (
                  <ProductRow
                    key={p.id}
                    p={p}
                    action={
                      <Button size="sm" color="danger" outline onClick={() => unassign(p.id)}>
                        Remove
                      </Button>
                    }
                  />
                ))}
              </tbody>
            </Table>
          </div>
          <Pager meta={data.meta} onPage={setPage} />
        </>
      )}

      <Modal isOpen={!!conflictInfo} toggle={() => setConflictInfo(null)} centered>
        <ModalHeader toggle={() => setConflictInfo(null)}>Some products belong to another seller</ModalHeader>
        <ModalBody>
          <p>A product can only have one seller. These are assigned elsewhere:</p>
          <ul className="mb-0">
            {conflictInfo?.taken.map((t) => (
              <li key={t.product_id}>
                Product #{t.product_id}: {t.seller_name}
              </li>
            ))}
          </ul>
        </ModalBody>
        <ModalFooter>
          <Button color="light" className="border" onClick={() => setConflictInfo(null)}>
            Cancel
          </Button>
          <Button color="primary" onClick={() => assign.mutate({ ids: conflictInfo.ids, move: true }, { onSuccess: conflictInfo.done })}>
            Move them to this seller
          </Button>
        </ModalFooter>
      </Modal>
    </>
  );
};

const ACTIONS = {
  "seller.created": "Seller created",
  "seller.updated": "Details changed",
  "seller.profile_updated": "Profile changed by the seller",
  "seller.products_assigned": "Products assigned",
  "seller.product_removed": "Product removed",
  "seller_user.created": "Login added",
  "seller_user.updated": "Login changed",
  "seller_user.password_reset": "Password reset by admin",
  "seller_user.password_changed": "Password changed by the seller",
  "seller.created_from_application": "Created from a seller application",
};

const ActivityTab = ({ items = [] }) =>
  !items.length ? (
    <Empty title="No activity yet" />
  ) : (
    <div className="table-responsive border-table">
      <Table className="theme-table align-middle mb-0">
        <thead>
          <tr>
            <th>When</th>
            <th>What</th>
            <th>By</th>
          </tr>
        </thead>
        <tbody>
          {items.map((a) => (
            <tr key={a.id}>
              <td className="text-nowrap">{dateTime(a.created_at)}</td>
              <td>{ACTIONS[a.action] || a.action}</td>
              <td className="text-capitalize">
                {a.actor_type}
                {a.actor_id ? ` #${a.actor_id}` : ""}
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
    </div>
  );

export default SellerDetails;
