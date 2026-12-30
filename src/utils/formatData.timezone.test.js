import { describe, it, expect, vi, afterEach } from "vitest";
import { formatDate } from "./formatData";

afterEach(() => vi.unstubAllEnvs());

describe("B13 quote dates are calendar days", () => {
  it.each(["America/Guatemala", "Europe/Madrid", "Pacific/Auckland"])("does not shift in %s", (zone) => {
    vi.stubEnv("TZ", zone);
    expect(formatDate("2026-04-10")).toBe("10 avril 2026");
  });
});
