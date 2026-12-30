import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { RouterProvider, createMemoryRouter } from "react-router-dom";
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../services/quoteService", () => ({
  quoteService: { getById: vi.fn(), update: vi.fn(), create: vi.fn(), getHistory: vi.fn() },
}));
vi.mock("../services/unsplashService", () => ({ unsplashService: { search: vi.fn() } }));
import { quoteService } from "../services/quoteService";
import { unsplashService } from "../services/unsplashService";
import QuoteCreatePage from "./QuoteCreatePage";
import QuoteEditPage from "./QuoteEditPage";

function setup(path, element) {
  const router = createMemoryRouter(
    [{ path, element }, { path: "/dashboard", element: <p>dashboard</p> }],
    { initialEntries: [path.replace(":id", "1")] },
  );
  render(<RouterProvider router={router} />);
}
// true when the browser would ask for confirmation before leaving the page
const unloadBlocked = () => !window.dispatchEvent(new Event("beforeunload", { cancelable: true }));

beforeEach(() => {
  vi.clearAllMocks();
  quoteService.getHistory.mockResolvedValue([]);
});

describe("B11 unsaved work is not lost silently", () => {
  it("warns before a refresh or a forced redirect, only once something changed", async () => {
    setup("/quotes/new", <QuoteCreatePage />);
    expect(unloadBlocked()).toBe(false);
    await userEvent.type(screen.getByPlaceholderText("ex: Anna Saulnier"), "Ann");
    expect(unloadBlocked()).toBe(true);
  });

  it("counts a newly picked cover image as unsaved work", async () => {
    quoteService.getById.mockResolvedValue({ id: 1, status: "PENDING", title: "Voyage", destination: "Peru", days: [] });
    unsplashService.search.mockResolvedValue([{ id: "a", url: "https://img/a", thumb: "https://img/t", photographer: "Zoe" }]);
    setup("/quotes/:id/edit", <QuoteEditPage />);
    await userEvent.click(await screen.findByRole("button", { name: /Chercher image/ }));
    await userEvent.click(await screen.findByRole("button", { name: "Sélectionner la photo de Zoe" }));
    expect(unloadBlocked()).toBe(true);
  });

  it("tells how to keep the work when saving with an expired session", async () => {
    quoteService.update.mockRejectedValue({ response: { status: 401, data: {} } });
    quoteService.getById.mockResolvedValue({
      id: 1, status: "PENDING", title: "Voyage", clientName: "Ann", participantCount: 1, destination: "Peru",
      startDate: "2027-03-01", endDate: "2027-03-02", pricePerPerson: 10, currency: "EUR", days: [],
    });
    setup("/quotes/:id/edit", <QuoteEditPage />);
    await userEvent.click(await screen.findByRole("button", { name: "Enregistrer les modifications" }));
    expect(await screen.findAllByText(/Session expirée.*autre onglet/)).not.toHaveLength(0);
  });
});
