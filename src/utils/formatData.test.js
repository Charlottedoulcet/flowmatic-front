import { describe, it, expect } from "vitest";
import { formatMoney } from "./formatData";

describe("formatMoney", () => {
  it("uses the euro sign for EUR and the ISO code for other currencies", () => {
    expect(formatMoney(1200, "EUR")).toMatch(/^1\s200\s€$/);
    expect(formatMoney(50, "USD")).toMatch(/^50\sUSD$/);
  });

  it("defaults to EUR when the currency is missing", () => {
    expect(formatMoney(100)).toMatch(/^100\s€$/);
    expect(formatMoney(100, null)).toMatch(/^100\s€$/);
  });
});
