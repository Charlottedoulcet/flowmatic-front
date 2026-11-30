import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import SupplementList from "./SupplementList";

describe("SupplementList", () => {
  it("does not hardcode a currency in the price headers", () => {
    render(<SupplementList fields={[]} register={vi.fn()} errors={{}} append={vi.fn()} remove={vi.fn()} />);
    expect(screen.getByText("Prix/pers.")).toBeInTheDocument();
    expect(screen.getByText("Prix total")).toBeInTheDocument();
  });
});
