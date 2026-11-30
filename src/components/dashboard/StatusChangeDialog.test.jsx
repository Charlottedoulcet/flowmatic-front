import { render } from "@testing-library/react";
import { describe, it, expect, vi, afterEach } from "vitest";
import StatusChangeDialog from "./StatusChangeDialog";

describe("StatusChangeDialog", () => {
  afterEach(() => vi.restoreAllMocks());

  it("does not hand MUI an out-of-range value when the quote prop changes", () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { rerender } = render(<StatusChangeDialog quote={{ id: 1, status: "SIGNED" }} onChanged={() => {}} onClose={() => {}} />);
    rerender(<StatusChangeDialog quote={{ id: 2, status: "PENDING" }} onChanged={() => {}} onClose={() => {}} />);
    expect([...err.mock.calls, ...warn.mock.calls].flat().join(" ")).not.toMatch(/out-of-range/);
  });
});
