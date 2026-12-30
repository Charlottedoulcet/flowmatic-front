import { describe, it, expect } from "vitest";
import { canEditQuote, canDeleteQuote, editBlockedReason, deleteBlockedReason } from "./quoteRules";

describe("quoteRules", () => {
  it.each([["PENDING", true], ["SENT", true], ["SIGNED", false], ["PAID", false], ["CANCELLED", false]])(
    "canEditQuote(%s) = %s", (status, expected) => expect(canEditQuote(status)).toBe(expected));

  it.each([
    ["PENDING", null, true], ["SENT", null, true], ["CANCELLED", null, true],
    ["SIGNED", null, false], ["PAID", null, false],
    ["CANCELLED", "2026-01-02T10:00:00", false], ["SENT", "2026-01-02T10:00:00", false],
  ])("canDeleteQuote(%s, signedAt=%s) = %s", (status, signedAt, expected) =>
    expect(canDeleteQuote({ status, signedAt })).toBe(expected));

  it("gives French reasons only when blocked", () => {
    expect(editBlockedReason("SIGNED")).toBe("Un devis signé ne peut plus être modifié");
    expect(editBlockedReason("PAID")).toBe("Un devis payé ne peut plus être modifié");
    expect(editBlockedReason("CANCELLED")).toBe("Un devis annulé ne peut plus être modifié");
    expect(editBlockedReason("SENT")).toBeNull();
    expect(deleteBlockedReason({ status: "SIGNED" })).toBe("Un devis signé ne peut pas être supprimé");
    expect(deleteBlockedReason({ status: "PAID" })).toBe("Un devis payé ne peut pas être supprimé");
    expect(deleteBlockedReason({ status: "CANCELLED" })).toBeNull();
    expect(deleteBlockedReason({ status: "CANCELLED", signedAt: "2026-01-02T10:00:00" })).toBe("Un devis signé ne peut pas être supprimé");
  });
});
