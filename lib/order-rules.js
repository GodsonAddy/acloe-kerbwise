/** The platform only allows paid -> fulfilled. */
export function canFulfill(order) {
  return order?.status === "paid";
}

/** Why the fulfil button stays disabled, for the packer to read. */
export function fulfillBlockReason(order) {
  if (!order) return "Order not loaded";
  switch (order.status) {
    case "new":
      return "Not paid yet, so it cannot be packed";
    case "fulfilled":
      return "Already fulfilled";
    case "cancelled":
      return "Cancelled orders cannot be fulfilled";
    default:
      return null;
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
