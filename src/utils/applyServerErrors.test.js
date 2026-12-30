import { describe, it, expect, vi } from "vitest";
import { applyServerErrors } from "./applyServerErrors";

const err400 = (message) => ({ response: { status: 400, data: { message } } });
const KNOWN = ["pricePerPerson", "currency", "accommodations.*.location"];

describe("applyServerErrors", () => {
  it("maps 'field: message' pairs to setError and returns no toast", () => {
    const setError = vi.fn();
    const toast = applyServerErrors(err400("pricePerPerson: Le prix doit être positif, currency: Devise invalide"), setError, KNOWN);
    expect(setError).toHaveBeenCalledWith("pricePerPerson", { type: "server", message: "Le prix doit être positif" });
    expect(setError).toHaveBeenCalledWith("currency", { type: "server", message: "Devise invalide" });
    expect(toast).toBeNull();
  });

  it("keeps commas inside a French message", () => {
    const setError = vi.fn();
    applyServerErrors(err400("currency: Trois lettres, en majuscules, svp"), setError, KNOWN);
    expect(setError).toHaveBeenCalledWith("currency", { type: "server", message: "Trois lettres, en majuscules, svp" });
  });

  it("maps nested paths like accommodations[0].location", () => {
    const setError = vi.fn();
    const toast = applyServerErrors(err400("accommodations[0].location: Le lieu est obligatoire"), setError, KNOWN);
    expect(setError).toHaveBeenCalledWith("accommodations.0.location", { type: "server", message: "Le lieu est obligatoire" });
    expect(toast).toBeNull();
  });

  it("falls back to a toast with only the message part for unmapped fields", () => {
    const setError = vi.fn();
    const toast = applyServerErrors(err400("currency: Devise invalide, endDate: La date de fin est invalide"), setError, KNOWN);
    expect(setError).toHaveBeenCalledTimes(1);
    expect(toast).toBe("La date de fin est invalide");
    expect(toast).not.toMatch(/endDate/);
  });

  it("uses getErrorMessage for non-400 errors and plain messages", () => {
    const setError = vi.fn();
    expect(applyServerErrors({ response: { status: 409, data: { message: "Email déjà utilisé" } } }, setError, KNOWN)).toBe("Email déjà utilisé");
    expect(applyServerErrors(err400("Données invalides"), setError, KNOWN)).toBe("Données invalides");
    expect(applyServerErrors({ code: "ERR_NETWORK", request: {} }, setError, KNOWN)).toBe("Pas de connexion internet");
    expect(setError).not.toHaveBeenCalled();
  });
});
