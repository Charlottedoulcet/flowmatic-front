import { describe, it, expect, beforeEach } from "vitest";
import { api } from "./api";

const failWith = (status) => (config) =>
  Promise.reject({ config, response: { status, data: {} } });

describe("api response interceptor", () => {
  beforeEach(() => {
    localStorage.setItem("token", "t");
    localStorage.setItem("user", "{}");
  });

  it("does not log the user out on 403", async () => {
    await expect(api.get("/quotes/1", { adapter: failWith(403) })).rejects.toBeDefined();
    expect(localStorage.getItem("token")).toBe("t");
    expect(localStorage.getItem("user")).toBe("{}");
    expect(window.location.href).not.toContain("roleChanged");
  });
});
