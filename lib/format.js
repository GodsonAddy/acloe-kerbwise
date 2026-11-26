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

/** Format a pound amount as the shop expects to read it, e.g. £183.00. */
export function formatMoney(amount) {
  return gbp.format(amount);
}

/**
 * Absolute London date-time, e.g. "26 Nov, 11:38". Never relative: some
 * packer phones have the wrong clock, so "5 min ago" can lie.
 */
export function formatDateTime(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return dayTime.format(date);
}
