import { describe, expect, it } from "vitest";
import { canFulfill, fulfillBlockReason, pickScanTarget } from "./order-rules";

const order = (over = {}) => ({
  id: "ord_1",
  number: 2201,
  status: "paid",
  ...over,
});

describe("canFulfill", () => {
  it("only allows a paid order to be fulfilled", () => {
    expect(canFulfill(order({ status: "paid" }))).toBe(true);
    for (const status of ["new", "fulfilled", "cancelled"]) {
      expect(canFulfill(order({ status }))).toBe(false);
    }
    expect(canFulfill(null)).toBe(false);
  });
});

describe("fulfillBlockReason", () => {
  it("is null for a paid order and explains the rest", () => {
    expect(fulfillBlockReason(order({ status: "paid" }))).toBeNull();
    expect(fulfillBlockReason(order({ status: "new" }))).toMatch(/not paid/i);
    expect(fulfillBlockReason(order({ status: "fulfilled" }))).toMatch(/already/i);
    expect(fulfillBlockReason(order({ status: "cancelled" }))).toMatch(/cancelled/i);
  });
});

describe("pickScanTarget", () => {
  const orders = [order({ id: "a", number: 2201 }), order({ id: "b", number: 2202 })];

  it("opens the exact order number a scanner types", () => {
    expect(pickScanTarget(orders, "2202")?.id).toBe("b");
    expect(pickScanTarget(orders, "  2201\n")?.id).toBe("a");
  });

  it("opens a lone filtered result", () => {
    expect(pickScanTarget([orders[0]], "wright")?.id).toBe("a");
  });

  it("stays put when the match is ambiguous or absent", () => {
    expect(pickScanTarget(orders, "wright")).toBeNull();
    expect(pickScanTarget(orders, "9999")).toBeNull();
    expect(pickScanTarget([], "2201")).toBeNull();
    expect(pickScanTarget(orders, "")).toBeNull();
  });
});
