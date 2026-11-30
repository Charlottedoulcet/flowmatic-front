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

  it("leaves free-text day dates unchanged instead of showing Invalid Date", () => {
    render(<PreviewItinerarySummary days={[{ dayNumber: 1, date: "samedi 11 avril", summary: "Arrivée" }]} />);
    expect(screen.getByText("samedi 11 avril")).toBeInTheDocument();
    expect(screen.queryByText(/Invalid/)).not.toBeInTheDocument();
  });

  it("does not format an impossible ISO date", () => {
    render(<PreviewItinerarySummary days={[{ dayNumber: 1, date: "2027-13-45", summary: "x" }]} />);
    expect(screen.getByText("2027-13-45")).toBeInTheDocument();
  });
});
