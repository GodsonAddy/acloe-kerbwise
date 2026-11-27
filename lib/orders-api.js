/**
 * Browser-side calls to the same-origin /api proxy. The bearer key lives in
 * the route handlers, never in this bundle. Every call resolves to
 * { ok, status, data } so callers can branch on upstream codes.
 */
async function request(path, options) {
  let res;
  try {
    res = await fetch(path, options);
  } catch {
    return { ok: false, status: 0, data: null };
  }
  const data = await res.json().catch(() => null);
  return { ok: res.ok, status: res.status, data };
}

export function fetchOrders(params) {
  return request(`/api/orders?${params.toString()}`);
}

export function fetchOrder(id) {
  return request(`/api/orders/${encodeURIComponent(id)}`);
}

export function fulfillOrder(id, version) {
  return request(`/api/orders/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status: "fulfilled", version }),
  });
}
