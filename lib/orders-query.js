export const PAGE_SIZE = 50;

const SORT_KEYS = new Set(["createdAt", "total", "customer", "status"]);
const DIRECTIONS = new Set(["asc", "desc"]);

/**
 * Turn desk UI state into the /orders query string the API expects.
 * Omits unset filters, always pages at PAGE_SIZE, and keeps page >= 1.
 */
export function buildOrdersQuery({ q, status, sort, dir, page } = {}) {
  const params = new URLSearchParams();
  const query = (q ?? "").trim();
  if (query) params.set("q", query);
  if (status && status !== "all") params.set("status", status);
  params.set("sort", SORT_KEYS.has(sort) ? sort : "createdAt");
  params.set("dir", DIRECTIONS.has(dir) ? dir : "desc");
  params.set("page", String(Math.max(1, Number.parseInt(page, 10) || 1)));
  params.set("pageSize", String(PAGE_SIZE));
  return params;
}
