import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "./api";

// The request leaves with the old token; another account signs in before the answer arrives.
const answerAfterNewLogin = (status) => (config) => {
  localStorage.setItem("token", "new");
  return Promise.reject({ config, response: { status, data: {} } });
};

beforeEach(() => {
  localStorage.setItem("token", "old");
  localStorage.setItem("user", "{}");
  vi.stubGlobal("location", { pathname: "/settings", href: "/settings" });
});
afterEach(() => vi.unstubAllGlobals());

describe("late answers to an old session", () => {
  it.each([401, 403])("a late %i leaves the new session alone", async (status) => {
    await expect(api.get("/x", { adapter: answerAfterNewLogin(status) })).rejects.toBeDefined();
    expect(localStorage.getItem("token")).toBe("new");
    expect(localStorage.getItem("user")).toBe("{}");
    expect(window.location.href).toBe("/settings");
  });
});
