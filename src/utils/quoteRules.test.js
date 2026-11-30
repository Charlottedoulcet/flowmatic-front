import { describe, it, expect } from "vitest";
import { canEditQuote, canDeleteQuote, editBlockedReason, deleteBlockedReason } from "./quoteRules";

describe("quoteRules", () => {
  it.each([["PENDING", true], ["SENT", true], ["SIGNED", false], ["PAID", false], ["CANCELLED", false]])(
    "canEditQuote(%s) = %s", (status, expected) => expect(canEditQuote(status)).toBe(expected));

  it.each([["PENDING", true], ["SENT", true], ["CANCELLED", true], ["SIGNED", false], ["PAID", false]])(
    "canDeleteQuote(%s) = %s", (status, expected) => expect(canDeleteQuote(status)).toBe(expected));

  it("gives French reasons only when blocked", () => {
    expect(editBlockedReason("SIGNED")).toBe("Un devis signé ne peut plus être modifié");
    expect(editBlockedReason("PAID")).toBe("Un devis payé ne peut plus être modifié");
    expect(editBlockedReason("CANCELLED")).toBe("Un devis annulé ne peut plus être modifié");
    expect(editBlockedReason("SENT")).toBeNull();
    expect(deleteBlockedReason("SIGNED")).toBe("Un devis signé ne peut pas être supprimé");
    expect(deleteBlockedReason("PAID")).toBe("Un devis payé ne peut pas être supprimé");
    expect(deleteBlockedReason("CANCELLED")).toBeNull();
  });
});
