import { describe, it, expect } from "vitest";
import { getErrorMessage } from "./getErrorMessage";

const err = (status, data) => ({ response: { status, data } });

describe("getErrorMessage", () => {
  it("reports a network failure (ERR_NETWORK)", () => {
    expect(getErrorMessage({ code: "ERR_NETWORK", request: {} })).toBe("Pas de connexion internet");
  });
  it("reports a network failure when a request was sent but no response came back", () => {
    expect(getErrorMessage({ request: {} })).toBe("Pas de connexion internet");
  });
  it("reports a timeout (ECONNABORTED), even though a request exists", () => {
    expect(getErrorMessage({ code: "ECONNABORTED", request: {} })).toBe("Le serveur met trop de temps à répondre");
  });
  it("falls back for JS exceptions without a response", () => {
    expect(getErrorMessage(new TypeError("x is undefined"))).toBe("Une erreur est survenue, réessayez");
    expect(getErrorMessage(undefined)).toBe("Une erreur est survenue, réessayez");
  });
  it("does not expose raw 5xx server messages", () => {
    expect(getErrorMessage(err(500, { message: "NullPointerException at ..." }))).toBe("Une erreur est survenue, réessayez");
    expect(getErrorMessage(err(503, { message: "boom" }))).toBe("Une erreur est survenue, réessayez");
  });
  it("shows the server message on 404, or a default", () => {
    expect(getErrorMessage(err(404, { message: "Devis introuvable" }))).toBe("Devis introuvable");
    expect(getErrorMessage(err(404, {}))).toBe("Élément introuvable");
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
