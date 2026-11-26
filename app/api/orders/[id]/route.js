import { proxyToOrdersApi } from "@/lib/orders-proxy";

const ID_PATTERN = /^[A-Za-z0-9_-]+$/;
const PATCHABLE = new Set(["fulfilled", "cancelled"]);

const invalid = (error, status) => Response.json({ error }, { status });

export async function GET(_request, { params }) {
  const { id } = await params;
  if (!ID_PATTERN.test(id)) return invalid("invalid_id", 400);
  return proxyToOrdersApi(`/orders/${encodeURIComponent(id)}`);
}

export async function PATCH(request, { params }) {
  const { id } = await params;
  if (!ID_PATTERN.test(id)) return invalid("invalid_id", 400);

  let body;
  try {
    body = await request.json();
  } catch {
    return invalid("invalid_body", 422);
  }
  if (
    !body ||
    !PATCHABLE.has(body.status) ||
    !Number.isInteger(body.version) ||
    body.version < 0
  ) {
    return invalid("invalid_body", 422);
  }

  return proxyToOrdersApi(`/orders/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status: body.status, version: body.version }),
  });
}
