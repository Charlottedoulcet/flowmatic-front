import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import PreviewCoverImage from "./PreviewCoverImage";

const base = { title: "T", destination: "Rome", clientName: "C" };
const bg = () => screen.getByRole("img", { name: /couverture/ }).style.backgroundImage;

describe("PreviewCoverImage", () => {
  it("renders a safe https url, quoted", () => {
    render(<PreviewCoverImage quote={{ ...base, coverImageUrl: "https://img.test/a.jpg" }} />);
    expect(getComputedStyle(screen.getByRole("img", { name: /couverture/ })).backgroundImage).toContain("https://img.test/a.jpg");
  });

  it.each([
    'https://x.test/a.jpg"); background: url(https://evil.test/p',
    "javascript:alert(1)",
    "https://x.test/a b.jpg)",
    "https://x.test/a.jpg'",
  ])("renders no image for malicious url %s", (url) => {
    render(<PreviewCoverImage quote={{ ...base, coverImageUrl: url }} />);
    expect(getComputedStyle(screen.getByRole("img", { name: /couverture/ })).backgroundImage).toBe("none");
    expect(bg()).not.toContain("evil");
  });

  it("shows the agency initial when there is no logo", () => {
    render(<PreviewCoverImage agency={{ name: "Horizons" }} quote={base} />);
    expect(screen.getByText("H")).toBeInTheDocument();
  });
});
