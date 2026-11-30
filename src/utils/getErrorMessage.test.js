import { describe, it, expect } from "vitest";
import { getErrorMessage } from "./getErrorMessage";

const err = (status, data) => ({ response: { status, data } });

describe("getErrorMessage", () => {
  it("reports a network failure when there is no response", () => {
    expect(getErrorMessage(new Error("Network Error"))).toBe("Pas de connexion internet");
  });
  it("maps 403", () => {
    expect(getErrorMessage(err(403, { message: "x" }))).toBe("Accès refusé");
  });
  it("maps 502", () => {
    expect(getErrorMessage(err(502, {}))).toBe("Service externe indisponible, réessayez");
  });
  it("uses the backend message when it is a string", () => {
    expect(getErrorMessage(err(400, { message: "Email déjà utilisé" }))).toBe("Email déjà utilisé");
  });
  it("falls back to a generic message", () => {
    expect(getErrorMessage(err(500, { message: { a: 1 } }))).toBe("Une erreur est survenue, réessayez");
    expect(getErrorMessage(err(500, undefined))).toBe("Une erreur est survenue, réessayez");
  });
});
