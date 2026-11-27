const gbp = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "GBP",
});

const dayTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/London",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

/** Format a pound amount as the shop expects to read it, e.g. £183.00.
 *  The list feed sometimes sends a preformatted string ("£107.50"). */
export function formatMoney(amount) {
  const n =
    typeof amount === "string"
      ? Number.parseFloat(amount.replace(/[^0-9.\-]/g, ""))
      : amount;
  return Number.isFinite(n) ? gbp.format(n) : "£--";
}

/**
 * Absolute London date-time, e.g. "26 Nov, 11:38". Never relative: some
 * packer phones have the wrong clock, so "5 min ago" can lie.
 * The list feed sometimes sends epoch seconds instead of ISO strings.
 */
export function formatDateTime(value) {
  const date = new Date(
    typeof value === "number" && value < 1e12 ? value * 1000 : value,
  );
  if (Number.isNaN(date.getTime())) return "";
  return dayTime.format(date);
}
