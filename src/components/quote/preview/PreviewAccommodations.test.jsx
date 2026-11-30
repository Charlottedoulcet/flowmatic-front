import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import PreviewAccommodations from "./PreviewAccommodations";

describe("PreviewAccommodations", () => {
  it("shows a French photo placeholder", () => {
    render(<PreviewAccommodations accommodations={[{ name: "Hotel Sol" }]} />);
    expect(screen.getByText("Photo à venir")).toBeInTheDocument();
    expect(screen.queryByText("Photo")).not.toBeInTheDocument();
  });
});
