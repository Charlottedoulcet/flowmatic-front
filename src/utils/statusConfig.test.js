import { describe, it, expect } from "vitest";
import { STATUS_TRANSITIONS } from "./statusConfig";

describe("STATUS_TRANSITIONS", () => {
  it("matches the backend lifecycle, including SIGNED -> CANCELLED", () => {
    expect(STATUS_TRANSITIONS).toEqual({
      PENDING: ["SENT", "CANCELLED"],
      SENT: ["SIGNED", "CANCELLED"],
      SIGNED: ["PAID", "CANCELLED"],
      PAID: [],
      CANCELLED: [],
    });
  });
});
