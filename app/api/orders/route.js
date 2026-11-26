import { proxyToOrdersApi } from "@/lib/orders-proxy";

const FORWARDED = ["q", "status", "sort", "dir", "page", "pageSize"];

export async function GET(request) {
  const upstream = new URLSearchParams();
  for (const key of FORWARDED) {
    const value = request.nextUrl.searchParams.get(key);
    if (value !== null) upstream.set(key, value);
  }
  return proxyToOrdersApi(`/orders?${upstream.toString()}`);
}
