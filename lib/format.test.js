import { describe, expect, it } from "vitest";
import { formatDateTime, formatMoney } from "./format";

describe("formatMoney", () => {
  it("formats whole pounds with two decimals", () => {
    expect(formatMoney(183)).toBe("£183.00");
  });

  it("formats pence correctly", () => {
    expect(formatMoney(176.99)).toBe("£176.99");
  });
});

describe("formatDateTime", () => {
  it("renders an absolute London date and time", () => {
    expect(formatDateTime("2026-11-26T11:38:37.667Z")).toBe("26 Nov, 11:38");
  });

  it("applies daylight saving for the shop's clock", () => {
    expect(formatDateTime("2026-07-01T15:04:00.000Z")).toBe("1 Jul, 16:04");
  });

  it("returns empty for an unparseable date", () => {
    expect(formatDateTime("not a date")).toBe("");
  });
});
