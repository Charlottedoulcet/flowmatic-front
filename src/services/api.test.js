import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { api } from "./api";

const failWith = (status) => (config) =>
  Promise.reject({ config, response: { status, data: {} } });

const at = (pathname) => vi.stubGlobal("location", { pathname, href: pathname });

describe("api response interceptor", () => {
  beforeEach(() => {
    localStorage.setItem("token", "t");
    localStorage.setItem("user", "{}");
  });
  afterEach(() => vi.unstubAllGlobals());

  it.each(["/settings", "/employees", "/quotes/new", "/quotes/12/edit"])(
    "logs out and redirects with roleChanged on 403 from role-guarded page %s",
    async (path) => {
      at(path);
      await expect(api.get("/x", { adapter: failWith(403) })).rejects.toBeDefined();
      expect(localStorage.getItem("token")).toBeNull();
      expect(localStorage.getItem("user")).toBeNull();
      expect(window.location.href).toBe("/login?roleChanged=1");
    },
  );

  it.each(["/dashboard", "/quotes/12/preview"])("does not log out on 403 from %s", async (path) => {
    at(path);
    await expect(api.get("/x", { adapter: failWith(403) })).rejects.toBeDefined();
    expect(localStorage.getItem("token")).toBe("t");
    expect(window.location.href).toBe(path);
  });

  it("still logs out and redirects to /login on 401", async () => {
    at("/dashboard");
    await expect(api.get("/x", { adapter: failWith(401) })).rejects.toBeDefined();
    expect(localStorage.getItem("token")).toBeNull();
    expect(window.location.href).toBe("/login");
  });
});
