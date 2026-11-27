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
    for (const status of ["new", "fulfilled", "cancelled", "on_hold", "part_refunded"]) {
      expect(canFulfill(order({ status }))).toBe(false);
    }
    expect(canFulfill(null)).toBe(false);
  });

  it("tolerates the stray whitespace the real feed sends", () => {
    expect(canFulfill(order({ status: "paid " }))).toBe(true);
    expect(canFulfill(order({ status: "Paid" }))).toBe(true);
  });
});

describe("fulfillBlockReason", () => {
  it("is null for a paid order and explains the rest", () => {
    expect(fulfillBlockReason(order({ status: "paid" }))).toBeNull();
    expect(fulfillBlockReason(order({ status: "new" }))).toMatch(/not paid/i);
    expect(fulfillBlockReason(order({ status: "on_hold" }))).toMatch(/hold/i);
    expect(fulfillBlockReason(order({ status: "part_refunded" }))).toMatch(/refunded/i);
    expect(fulfillBlockReason(order({ status: "fulfilled" }))).toMatch(/already/i);
    expect(fulfillBlockReason(order({ status: "cancelled" }))).toMatch(/cancelled/i);
  });

  it("names a reason even for statuses the desk does not know", () => {
    expect(fulfillBlockReason(order({ status: "mystery" }))).toBeTruthy();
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
