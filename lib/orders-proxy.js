const API_BASE = process.env.ORDERS_API ?? "http://localhost:4000";
const API_KEY = process.env.ORDERS_API_KEY ?? "desk-demo-key";

/**
 * Forward one request to the platform API with the shared key attached, and
 * pass its status and body straight back. The key stays server-side: the desk
 * UI only ever calls same-origin /api routes.
 */
export async function proxyToOrdersApi(path, init = {}) {
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: { Authorization: `Bearer ${API_KEY}`, ...init.headers },
      cache: "no-store",
    });
    const body = await res.text();
    return new Response(body, {
      status: res.status,
      headers: {
        "Content-Type": res.headers.get("Content-Type") ?? "application/json",
      },
    });
  } catch {
    return Response.json({ error: "orders_api_unavailable" }, { status: 502 });
  }
}
