"use client";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Col, Modal, ModalBody, ModalFooter, ModalHeader, Row, Table } from "reactstrap";
import { sellerApi, v2FieldErrors, v2Message } from "@/Utils/AxiosUtils/apiV2";
import { ToastNotification } from "@/Utils/CustomFunctions/ToastNotification";
import { Empty, ErrorBox, Field, Loading, StatusBadge, V2Card, dateTime } from "@/Components/V2/V2UI";
import useSellerMe from "@/Components/V2/useSellerMe";

const Staff = () => {
  const qc = useQueryClient();
  const { data: me } = useSellerMe();
  const isOwner = me?.user?.role === "owner";
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["seller-staff"],
    enabled: isOwner,
    queryFn: async () => (await sellerApi.get("seller/users")).data.data,
  });
  const [modal, setModal] = useState(null); // { mode: 'add' } | { mode: 'reset', user }
  const [values, setValues] = useState({});
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  if (me && !isOwner) return <V2Card title="Staff">Only the store owner can manage staff logins.</V2Card>;

  const open = (m) => {
    setModal(m);
    setValues(m.mode === "add" ? { name: "", phone: "", email: "", password: "" } : { password: "" });
    setErrors({});
  };
  const on = (k, v) => setValues((p) => ({ ...p, [k]: v }));
  const reload = () => qc.invalidateQueries({ queryKey: ["seller-staff"] });

  const submit = async () => {
    setBusy(true);
    setErrors({});
    try {
      if (modal.mode === "add") {
        await sellerApi.post("seller/users", values);
        ToastNotification("success", "Staff login added.");
      } else {
        await sellerApi.patch(`seller/users/${modal.user.id}`, { password: values.password });
        ToastNotification("success", `New password set for ${modal.user.name}.`);
      }
      setModal(null);
      reload();
    } catch (e) {
      setErrors(v2FieldErrors(e));
      ToastNotification("error", v2Message(e));
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (u) => {
    try {
      await sellerApi.patch(`seller/users/${u.id}`, { status: u.status === "active" ? "disabled" : "active" });
      ToastNotification("success", u.status === "active" ? `${u.name} can no longer sign in.` : `${u.name} can sign in again.`);
      reload();
    } catch (e) {
      ToastNotification("error", v2Message(e));
    }
  };

  return (
    <V2Card
      title="Staff"
      subtitle="Staff can see your store, products and (soon) orders, but can't change the store profile."
      actions={
        <Button color="primary" onClick={() => open({ mode: "add" })}>
          Add staff
        </Button>
      }
    >
      {isLoading || !me ? (
        <Loading />
      ) : isError ? (
        <ErrorBox message={v2Message(error)} onRetry={refetch} />
      ) : !data?.length ? (
        <Empty title="No logins" />
      ) : (
        <div className="table-responsive">
          <Table className="align-middle mb-0">
            <thead>
              <tr>
                <th>Name</th>
                <th>Mobile</th>
                <th>Role</th>
                <th>Last sign-in</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {data.map((u) => (
                <tr key={u.id}>
                  <td className="fw-semibold">{u.name}</td>
                  <td>{u.phone}</td>
                  <td>
                    <StatusBadge value={u.role} />
                  </td>
                  <td>{dateTime(u.last_login_at)}</td>
                  <td>
                    <StatusBadge value={u.status} />
                  </td>
                  <td className="text-end text-nowrap">
                    {u.role === "staff" && (
                      <>
                        <Button size="sm" color="light" className="border me-2" onClick={() => open({ mode: "reset", user: u })}>
                          Set new password
                        </Button>
                        <Button size="sm" color={u.status === "active" ? "danger" : "success"} outline onClick={() => toggle(u)}>
                          {u.status === "active" ? "Disable" : "Enable"}
                        </Button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
      )}

      <Modal isOpen={!!modal} toggle={() => setModal(null)} centered>
        <ModalHeader toggle={() => setModal(null)}>{modal?.mode === "add" ? "Add staff" : `New password for ${modal?.user?.name}`}</ModalHeader>
        <ModalBody>
          {modal?.mode === "add" ? (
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
              <Col md="12">
                <Field label="Password" name="password" value={values.password} onChange={on} error={errors.password} required hint="At least 8 characters" autoComplete="new-password" />
              </Col>
            </Row>
          ) : (
            <Field label="New password" name="password" value={values.password} onChange={on} error={errors.password} required hint="At least 8 characters" autoComplete="new-password" />
          )}
        </ModalBody>
        <ModalFooter>
          <Button color="light" className="border" onClick={() => setModal(null)}>
            Cancel
          </Button>
          <Button color="primary" disabled={busy} onClick={submit}>
            {busy ? "Saving…" : modal?.mode === "add" ? "Add staff" : "Set password"}
          </Button>
        </ModalFooter>
      </Modal>
    </V2Card>
  );
};

export default Staff;
