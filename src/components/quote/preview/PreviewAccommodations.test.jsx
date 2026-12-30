import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import PreviewAccommodations from "./PreviewAccommodations";

describe("PreviewAccommodations", () => {
  it("shows no empty photo frame", () => {
    render(<PreviewAccommodations accommodations={[{ name: "Hotel Sol" }]} />);
    expect(screen.getByText("Hotel Sol")).toBeInTheDocument();
    expect(screen.queryByText(/Photo/)).not.toBeInTheDocument();
  });
});
