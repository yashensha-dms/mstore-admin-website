/**
 * Works out which orders the alarm still has to ring for.
 *
 * It remembers the ids it has already handled, not just the highest one. Online
 * orders stay hidden from the list until they are paid, so an order can show up
 * AFTER a newer one; comparing with the highest id skipped those orders.
 */
export const SEEN_ORDERS_KEY = "alerted_order_ids";
const MAX_REMEMBERED = 500;

// Unpaid online orders are cancelled automatically: no alarm for those
export const needsAlert = (order) => {
  const cancelled = order?.order_status?.slug === "cancelled";
  const paid = (order?.payment_status || "").toUpperCase() === "COMPLETED";
  return !cancelled || paid;
};

/**
 * @param seenIds ids already handled, or null on the very first run
 * @param orders  latest orders from the API
 * @returns { fresh, seenIds } orders to ring for (oldest first) and the updated ids
 */
export const pickNewOrders = (seenIds, orders) => {
  const alertable = (orders || []).filter((o) => Number(o?.id) && needsAlert(o));

  // First run in this browser: remember what is there, don't ring for old orders
  if (!Array.isArray(seenIds)) {
    return { fresh: [], seenIds: alertable.map((o) => Number(o.id)) };
  }

  const seen = new Set(seenIds);
  // Anything older than what we remember is history, not a new order
  const oldest = seenIds.length ? seenIds.reduce((a, b) => Math.min(a, b)) : 0;
  const fresh = alertable
    .filter((o) => Number(o.id) > oldest && !seen.has(Number(o.id)))
    .sort((a, b) => Number(a.id) - Number(b.id));

  if (!fresh.length) return { fresh, seenIds };
  const next = [...seenIds, ...fresh.map((o) => Number(o.id))].sort((a, b) => b - a).slice(0, MAX_REMEMBERED);
  return { fresh, seenIds: next };
};

export const loadSeenOrderIds = () => {
  try {
    const ids = JSON.parse(localStorage.getItem(SEEN_ORDERS_KEY));
    return Array.isArray(ids) ? ids.map(Number).filter(Boolean) : null;
  } catch (e) {
    return null;
  }
};

export const saveSeenOrderIds = (ids) => {
  try {
    localStorage.setItem(SEEN_ORDERS_KEY, JSON.stringify(ids));
  } catch (e) {
    // Storage blocked or full: this tab still remembers them in memory
  }
};
