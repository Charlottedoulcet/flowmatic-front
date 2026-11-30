import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { server } from "../test/server";
import { api } from "./api";

const originalLocation = window.location;

beforeEach(() => {
  localStorage.setItem("token", "jwt");
  localStorage.setItem("user", "{}");
  vi.stubGlobal("location", { href: "http://localhost:3000/current" });
});
afterEach(() => vi.stubGlobal("location", originalLocation));

describe("api 401 interceptor", () => {
  it.each(["/auth/login", "/auth/register"])("does not clear storage nor redirect on 401 from %s", async (path) => {
    server.use(http.post(`*/api${path}`, () => new HttpResponse(null, { status: 401 })));

    await expect(api.post(path, {})).rejects.toMatchObject({ response: { status: 401 } });

    expect(localStorage.getItem("token")).toBe("jwt");
    expect(window.location.href).toBe("http://localhost:3000/current");
  });

  it("clears storage and redirects on 401 from other endpoints, even if the url merely contains /auth/login", async () => {
    server.use(http.get("*/api/quotes/auth/login", () => new HttpResponse(null, { status: 401 })));

    await expect(api.get("/quotes/auth/login")).rejects.toBeDefined();

    expect(localStorage.getItem("token")).toBeNull();
    expect(window.location.href).toBe("/login");
  });
});
