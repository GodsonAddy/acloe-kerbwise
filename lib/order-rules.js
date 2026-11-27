// The --real feed sends statuses with stray whitespace ("paid ").
const statusOf = (order) => String(order?.status ?? "").trim().toLowerCase();

/** The platform only allows paid -> fulfilled. */
export function canFulfill(order) {
  return statusOf(order) === "paid";
}

/** Why the fulfil button stays disabled, for the packer to read. */
export function fulfillBlockReason(order) {
  if (!order) return "Order not loaded";
  switch (statusOf(order)) {
    case "new":
      return "Not paid yet, so it cannot be packed";
    case "on_hold":
      return "On hold, so it cannot be packed";
    case "part_refunded":
      return "Partly refunded, so it cannot be fulfilled";
    case "fulfilled":
      return "Already fulfilled";
    case "cancelled":
      return "Cancelled orders cannot be fulfilled";
    case "paid":
      return null;
    default:
      return "This status cannot be fulfilled";
  }
}

/**
 * Scanner entry: typing an order number and pressing Enter should open it.
 * An exact order-number match wins; a single filtered result opens too;
 * anything ambiguous stays in the list.
 */
export function pickScanTarget(orders, query) {
  const text = (query ?? "").trim();
  if (!Array.isArray(orders) || orders.length === 0 || !text) return null;
  if (/^\d+$/.test(text)) {
    const exact = orders.find((o) => String(o.number) === text);
    if (exact) return exact;
  }
  return orders.length === 1 ? orders[0] : null;
}
