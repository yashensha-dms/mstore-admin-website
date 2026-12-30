"use client";
import { Badge, Button, Card, CardBody, FormFeedback, FormGroup, Input, Label, Spinner } from "reactstrap";

// Small building blocks for the v2 pages (Sellers, Group deals, Deal orders),
// styled with the admin theme's existing Bootstrap classes.

export const V2Card = ({ title, subtitle, actions, children, className = "" }) => (
  <Card className={className}>
    <CardBody>
      {(title || actions) && (
        <div className="title-header option-title d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div>
            {title && <h5 className="mb-0">{title}</h5>}
            {subtitle && <p className="text-muted mb-0 mt-1" style={{ fontSize: 14 }}>{subtitle}</p>}
          </div>
          {actions && <div className="d-flex flex-wrap gap-2">{actions}</div>}
        </div>
      )}
      {children}
    </CardBody>
  </Card>
);

const STATUS_COLORS = {
  active: "success",
  approved: "success",
  pending: "warning",
  new: "info",
  contacted: "primary",
  suspended: "danger",
  rejected: "secondary",
  disabled: "secondary",
  owner: "dark",
  staff: "light",
};

export const StatusBadge = ({ value, label }) => (
  <Badge color={STATUS_COLORS[value] || "secondary"} className={value === "staff" ? "text-dark border" : ""} pill>
    {label || (value ? value.charAt(0).toUpperCase() + value.slice(1) : "—")}
  </Badge>
);

export const Tabs = ({ items, value, onChange }) => (
  <ul className="nav nav-tabs mb-3" role="tablist">
    {items.map((t) => (
      <li className="nav-item" key={t.value}>
        <button type="button" role="tab" aria-selected={value === t.value} className={`nav-link ${value === t.value ? "active" : ""}`} onClick={() => onChange(t.value)}>
          {t.label}
          {t.count !== undefined && <span className="ms-2 badge rounded-pill bg-light text-dark border">{t.count}</span>}
        </button>
      </li>
    ))}
  </ul>
);

export const Pager = ({ meta, onPage }) => {
  if (!meta || meta.last_page <= 1) return null;
  return (
    <div className="d-flex align-items-center justify-content-between mt-3">
      <span className="text-muted" style={{ fontSize: 14 }}>
        Page {meta.current_page} of {meta.last_page} ({meta.total} total)
      </span>
      <div className="d-flex gap-2">
        <Button size="sm" color="light" className="border" disabled={meta.current_page <= 1} onClick={() => onPage(meta.current_page - 1)}>
          Previous
        </Button>
        <Button size="sm" color="light" className="border" disabled={meta.current_page >= meta.last_page} onClick={() => onPage(meta.current_page + 1)}>
          Next
        </Button>
      </div>
    </div>
  );
};

export const Loading = ({ label = "Loading…" }) => (
  <div className="d-flex align-items-center gap-2 text-muted py-4">
    <Spinner size="sm" /> {label}
  </div>
);

export const ErrorBox = ({ message, onRetry }) => (
  <div className="alert alert-danger d-flex align-items-center justify-content-between gap-2" role="alert">
    <span>{message}</span>
    {onRetry && (
      <Button size="sm" color="danger" outline onClick={onRetry}>
        Try again
      </Button>
    )}
  </div>
);

export const Empty = ({ title, children }) => (
  <div className="text-center py-5">
    <h6 className="mb-1">{title}</h6>
    {children && <p className="text-muted mb-0">{children}</p>}
  </div>
);

// Labelled input with its error message underneath
export const Field = ({ label, name, value, onChange, error, type = "text", hint, required, id, ...rest }) => (
  <FormGroup>
    <Label for={id || `f-${name}`} className="form-label-title mb-1">
      {label}
      {required && <span className="text-danger"> *</span>}
    </Label>
    <Input
      id={id || `f-${name}`}
      name={name}
      type={type}
      value={value ?? ""}
      onChange={(e) => onChange(name, type === "checkbox" ? e.target.checked : e.target.value)}
      invalid={!!error}
      {...rest}
    />
    {hint && !error && <small className="text-muted d-block mt-1">{hint}</small>}
    {error && <FormFeedback>{error}</FormFeedback>}
  </FormGroup>
);

export const money = (v) =>
  v === null || v === undefined || v === "" ? "—" : `₹${Number(v).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

export const dateTime = (v) =>
  v ? new Date(v).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }) : "—";
