import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import PreviewItinerarySummary from "./PreviewItinerarySummary";

describe("PreviewItinerarySummary", () => {
  it("formats day dates in French like the header, not as ISO", () => {
    render(<PreviewItinerarySummary days={[{ dayNumber: 1, date: "2027-03-10", summary: "Arrivée" }]} />);
    expect(screen.getByText("10 mars 2027")).toBeInTheDocument();
    expect(screen.queryByText("2027-03-10")).not.toBeInTheDocument();
  });

  it("shows a dash when a day has no date", () => {
    render(<PreviewItinerarySummary days={[{ dayNumber: 1, summary: "Arrivée" }]} />);
    expect(screen.getAllByText("—").length).toBeGreaterThan(0);
  });
});
