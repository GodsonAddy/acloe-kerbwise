import { describe, expect, it } from "vitest";
import { buildOrdersQuery, PAGE_SIZE } from "./orders-query";

describe("buildOrdersQuery", () => {
  it("always pages at 50 and defaults to newest first", () => {
    const params = buildOrdersQuery();
    expect(params.get("pageSize")).toBe(String(PAGE_SIZE));
    expect(params.get("page")).toBe("1");
    expect(params.get("sort")).toBe("createdAt");
    expect(params.get("dir")).toBe("desc");
  });

  it("omits the empty search and the all-status filter", () => {
    const params = buildOrdersQuery({ q: "  ", status: "all" });
    expect(params.has("q")).toBe(false);
    expect(params.has("status")).toBe(false);
  });

  it("passes through search, status, sort and direction", () => {
    const params = buildOrdersQuery({
      q: " 2348 ",
      status: "paid",
      sort: "total",
      dir: "asc",
      page: 3,
    });
    expect(params.get("q")).toBe("2348");
    expect(params.get("status")).toBe("paid");
    expect(params.get("sort")).toBe("total");
    expect(params.get("dir")).toBe("asc");
    expect(params.get("page")).toBe("3");
  });

  it("clamps page to at least 1 and rejects unknown sort keys", () => {
    const params = buildOrdersQuery({ page: 0, sort: "drop table" });
    expect(params.get("page")).toBe("1");
    expect(params.get("sort")).toBe("createdAt");
  });
});
