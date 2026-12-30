import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import PdfUploadZone from "./PdfUploadZone";

describe("PdfUploadZone", () => {
  it("announces a realistic waiting time", () => {
    render(<PdfUploadZone onExtract={() => {}} loading />);
    expect(screen.getByText(/jusqu'à 2 minutes/)).toBeInTheDocument();
  });
});
