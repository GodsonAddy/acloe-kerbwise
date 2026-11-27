import { describe, expect, it } from "vitest";
import { formatDateTime, formatMoney } from "./format";

describe("formatMoney", () => {
  it("formats whole pounds with two decimals", () => {
    expect(formatMoney(183)).toBe("£183.00");
  });

  it("formats pence correctly", () => {
    expect(formatMoney(176.99)).toBe("£176.99");
  });

  it("parses preformatted pound strings from the list feed", () => {
    expect(formatMoney("£107.50")).toBe("£107.50");
    expect(formatMoney("£1,233.00")).toBe("£1,233.00");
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

  it("reads epoch-seconds timestamps from the list feed", () => {
    expect(formatDateTime(1795785720)).toBe("27 Nov, 13:22");
  });
});
