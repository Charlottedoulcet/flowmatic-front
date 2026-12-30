import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import PreviewDayDetail from "./PreviewDayDetail";

describe("PreviewDayDetail", () => {
  it("shows the room type and what is included in the day", () => {
    render(<PreviewDayDetail day={{ dayNumber: 1, roomType: "1 chambre double", includedInDay: "Transfert, carte SIM" }} />);
    expect(screen.getByText("Type de chambre : 1 chambre double")).toBeInTheDocument();
    expect(screen.getByText("Inclus dans la journée : Transfert, carte SIM")).toBeInTheDocument();
  });

  it("shows no label for empty fields", () => {
    render(<PreviewDayDetail day={{ dayNumber: 1, roomType: "", includedInDay: null }} />);
    expect(screen.queryByText(/Type de chambre|Inclus dans/)).not.toBeInTheDocument();
  });
});
