import { afterEach, describe, expect, it, vi } from "vitest";
import { api } from "./api";
import { shareService } from "./shareService";

// The share dialog cannot be closed while these are pending, so they must not hang forever.
describe("shareService timeouts", () => {
  afterEach(() => vi.restoreAllMocks());

  it("bounds create and revoke at 15 seconds, without a global timeout", async () => {
    const post = vi.spyOn(api, "post").mockResolvedValue({ data: {} });
    const del = vi.spyOn(api, "delete").mockResolvedValue({});

    await shareService.create(7, 30);
    await shareService.revoke(7);

    expect(post).toHaveBeenCalledWith("/quotes/7/share-link", { expiresInDays: 30 }, { timeout: 15000 });
    expect(del).toHaveBeenCalledWith("/quotes/7/share-link", { timeout: 15000 });
    expect(api.defaults.timeout).toBe(0);
  });
});
