import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import CoverImage from "./CoverImage";
import { unsplashService } from "../../services/unsplashService";

vi.mock("../../services/unsplashService", () => ({ unsplashService: { search: vi.fn() } }));

describe("CoverImage errors", () => {
  it("shows the mapped error and never mentions Pexels", async () => {
    unsplashService.search.mockRejectedValue({ response: { status: 502, data: {} } });
    render(<CoverImage setValue={vi.fn()} destination="Paris" />);
    await userEvent.click(screen.getByRole("button", { name: /chercher image/i }));
    expect(await screen.findByText(/Service externe indisponible/)).toBeInTheDocument();
    expect(screen.queryByText(/Pexels/)).not.toBeInTheDocument();
  });
});
