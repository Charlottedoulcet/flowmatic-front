import { act, render } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, it, expect, beforeEach } from "vitest";
import { AuthProvider } from "./AuthContext.jsx";
import { useAuth } from "./useAuth";
import { server } from "../test/server";
import { api } from "../services/api";
import { getErrorMessage } from "../utils/getErrorMessage";

// Same shape as the backend token: the subject is the user id.
const jwt = (id, n = 0) => `h.${btoa(JSON.stringify({ sub: String(id), n })).replace(/=+$/, "")}.s`;
const signIn = (id) => {
  localStorage.setItem("token", jwt(id));
  localStorage.setItem("user", JSON.stringify({ id, roles: ["ROLE_EMPLOYEE"] }));
};

const auth = {};
function Probe() {
  Object.assign(auth, useAuth());
  return null;
}
const openTab = () => render(<AuthProvider><Probe /></AuthProvider>);

let created;
beforeEach(() => {
  created = 0;
  server.use(http.post("*/api/quotes", () => { created += 1; return HttpResponse.json({ id: 1 }); }));
});

describe("B12 another account signed in from a second tab", () => {
  it("does not send this tab's data with the other account's token", async () => {
    signIn(1);
    openTab();
    signIn(2); // the other tab
    const error = await api.post("/quotes", {}).catch((e) => e);
    expect(getErrorMessage(error)).toMatch(/autre compte/);
    expect(created).toBe(0);
  });

  it("catches the other tab between its two writes: new token, old user", async () => {
    signIn(1);
    openTab();
    localStorage.setItem("token", jwt(2));
    await expect(api.post("/quotes", {})).rejects.toBeDefined();
    expect(created).toBe(0);
  });

  it("lets the same account through after it signed in again elsewhere", async () => {
    signIn(1);
    openTab();
    localStorage.setItem("token", jwt(1, 1));
    await api.post("/quotes", {});
    expect(created).toBe(1);
  });

  it("logging out in a stale tab leaves the other account signed in", async () => {
    signIn(1);
    openTab();
    signIn(2); // the other tab
    await act(async () => auth.logout());
    expect(localStorage.getItem("token")).toBe(jwt(2));
    expect(localStorage.getItem("user")).toContain('"id":2');
    expect(auth.token).toBeNull();
    expect(auth.user).toBeNull();
  });

  it("logging out ends this tab's own session, even renewed elsewhere", async () => {
    signIn(1);
    openTab();
    localStorage.setItem("token", jwt(1, 1));
    await act(async () => auth.logout());
    expect(localStorage.getItem("token")).toBeNull();
    expect(localStorage.getItem("user")).toBeNull();
  });

  it("follows the account that signs in within this tab", async () => {
    signIn(1);
    openTab();
    auth.logout();
    auth.login({ token: jwt(2), userId: 2, roles: [] });
    await api.post("/quotes", {});
    expect(created).toBe(1);
  });
});
