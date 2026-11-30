import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import "@testing-library/jest-dom/vitest";
import QuotePreviewPage from "./QuotePreviewPage";
import { quoteService } from "../services/quoteService";
import { agencyService } from "../services/agencyService";

vi.mock("../services/quoteService", () => ({ quoteService: { getById: vi.fn() } }));
vi.mock("../services/agencyService", () => ({ agencyService: { getAgency: vi.fn() } }));
vi.mock("../context/useAuth", () => ({ useAuth: () => ({ hasRole: () => false }) }));
vi.mock("../components/quote/preview/PreviewTopbar", () => ({ default: () => null }));
vi.mock("../components/quote/preview/PreviewCoverImage", () => ({ default: () => null }));
vi.mock("../components/quote/preview/PreviewInfoGrid", () => ({ default: () => null }));
vi.mock("../components/quote/preview/PreviewTravelWishes", () => ({ default: () => null }));
vi.mock("../components/quote/preview/PreviewItinerarySummary", () => ({ default: () => null }));
vi.mock("../components/quote/preview/PreviewDayProgram", () => ({ default: () => null }));
vi.mock("../components/quote/preview/PreviewAccommodations", () => ({ default: () => null }));
vi.mock("../components/quote/preview/PreviewInclusions", () => ({ default: () => null }));
vi.mock("../components/quote/preview/PreviewSupplements", () => ({ default: () => null }));
vi.mock("../components/quote/preview/PreviewPaymentConditions", () => ({ default: () => null }));
vi.mock("../components/quote/preview/PreviewTermsConditions", () => ({ default: () => null }));

function renderPage() {
  render(
    <MemoryRouter initialEntries={["/quotes/1/preview"]}>
      <Routes><Route path="/quotes/:id/preview" element={<QuotePreviewPage />} /></Routes>
    </MemoryRouter>,
  );
}

describe("QuotePreviewPage errors", () => {
  afterEach(cleanup);

  it("shows 'Accès refusé' on 403 for the quote", async () => {
    quoteService.getById.mockRejectedValue({ response: { status: 403, data: {} } });
    agencyService.getAgency.mockResolvedValue({});
    renderPage();
    expect(await screen.findByText("Accès refusé")).toBeInTheDocument();
  });

  it("keeps the page and warns when branding fails to load", async () => {
    quoteService.getById.mockResolvedValue({ id: 1, status: "DRAFT", days: [] });
    agencyService.getAgency.mockRejectedValue({ response: { status: 403, data: {} } });
    renderPage();
    expect(await screen.findByText(/personnalisation de l'agence/i)).toBeInTheDocument();
  });
});
