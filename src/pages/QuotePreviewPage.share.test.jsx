import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import QuotePreviewPage from "./QuotePreviewPage";
import { quoteService } from "../services/quoteService";
import { agencyService } from "../services/agencyService";

vi.mock("../services/quoteService", () => ({ quoteService: { getById: vi.fn() } }));
vi.mock("../services/agencyService", () => ({ agencyService: { getAgency: vi.fn() } }));
const auth = vi.hoisted(() => ({ roles: ["EMPLOYEE"] }));
vi.mock("../context/useAuth", () => ({ useAuth: () => ({ hasRole: (r) => auth.roles.includes(r) }) }));
vi.mock("../components/quote/share/ShareDialog", () => ({
  default: ({ quoteId, quoteStatus, open }) => (open ? <div>share dialog for {quoteId} ({quoteStatus})</div> : null),
}));

function renderPage() {
  quoteService.getById.mockResolvedValue({ id: 42, status: "SENT", days: [] });
  agencyService.getAgency.mockResolvedValue({});
  render(
    <MemoryRouter initialEntries={["/quotes/42/preview"]}>
      <Routes><Route path="/quotes/:id/preview" element={<QuotePreviewPage />} /></Routes>
    </MemoryRouter>,
  );
}

describe("QuotePreviewPage sharing", () => {
  it("opens the share dialog for this quote from the Partager button", async () => {
    auth.roles = ["EMPLOYEE"];
    renderPage();

    await userEvent.click(await screen.findByRole("button", { name: "Partager" }));

    expect(screen.getByText("share dialog for 42 (SENT)")).toBeInTheDocument();
  });

  it("does not offer sharing to users without the EMPLOYEE role", async () => {
    auth.roles = ["ADMIN"];
    renderPage();

    await screen.findByText(/télécharger pdf/i);
    expect(screen.queryByRole("button", { name: "Partager" })).not.toBeInTheDocument();
  });
});
