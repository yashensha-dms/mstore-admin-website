"use client";
import { Badge, Progress } from "reactstrap";
import { money } from "./V2UI";

// Small pieces shared by the deal pages

const STATUS = {
  draft: ["Draft", "secondary"],
  pending_review: ["Waiting for review", "warning"],
  upcoming: ["Upcoming", "info"],
  live: ["Live", "success"],
  unlocked: ["Unlocked", "primary"],
  expired: ["Ended", "dark"],
  cancelled: ["Cancelled", "danger"],
};

export const DealStatus = ({ status }) => {
  const [label, color] = STATUS[status] || [status, "secondary"];
  return (
    <Badge color={color} pill className={color === "warning" ? "text-dark" : ""}>
      {label}
    </Badge>
  );
};

export const JoinProgress = ({ joined = 0, target = 1 }) => {
  const pct = Math.min(100, Math.round((joined / Math.max(1, target)) * 100));
  return (
    <div style={{ minWidth: 120 }}>
      <div className="d-flex justify-content-between" style={{ fontSize: 13 }}>
        <span>
          <strong>{joined}</strong> of {target}
        </span>
        <span className="text-muted">{pct}%</span>
      </div>
      <Progress value={pct} color={pct >= 100 ? "success" : "info"} style={{ height: 6 }} />
    </div>
  );
};

export const PriceCell = ({ d }) => (
  <div className="text-nowrap">
    <strong>{money(d.deal_price)}</strong>{" "}
    <span className="text-muted text-decoration-line-through" style={{ fontSize: 13 }}>
      {money(d.regular_price)}
    </span>
  </div>
);

// "Ends in 1d 4h" / "Starts in 3h" / "Ended 2 Dec"
export const timeLeft = (d) => {
  const now = Date.now();
  const start = new Date(d.starts_at).getTime();
  const end = new Date(d.ends_at).getTime();
  const span = (ms) => {
    const h = Math.floor(ms / 3600_000);
    const days = Math.floor(h / 24);
    return days ? `${days}d ${h % 24}h` : h ? `${h}h ${Math.floor((ms % 3600_000) / 60_000)}m` : `${Math.max(1, Math.floor(ms / 60_000))}m`;
  };
  if (now < start) return `Starts in ${span(start - now)}`;
  if (now < end) return `Ends in ${span(end - now)}`;
  return `Ended ${new Date(end).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`;
};
