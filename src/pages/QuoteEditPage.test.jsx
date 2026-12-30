import { render, screen, act, waitFor, fireEvent } from "@testing-library/react";
import { RouterProvider, createMemoryRouter } from "react-router-dom";
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../services/quoteService", () => ({
  quoteService: { getById: vi.fn(), update: vi.fn(), delete: vi.fn(), extract: vi.fn(), getHistory: vi.fn() },
}));
import { quoteService } from "../services/quoteService";
import QuoteEditPage from "./QuoteEditPage";

const quote = (over = {}) => ({ id: 1, title: "Voyage", status: "PENDING", days: [], ...over });

function setup(initial = "/quotes/1/edit") {
  const router = createMemoryRouter([{ path: "/quotes/:id/edit", element: <QuoteEditPage /> }], { initialEntries: [initial] });
  render(<RouterProvider router={router} />);
  return router;
}

describe("QuoteEditPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    quoteService.getHistory.mockResolvedValue([]);
  });

  it("shows the status history of the quote, even when the quote is locked", async () => {
    quoteService.getById.mockResolvedValue(quote({ status: "SIGNED" }));
    quoteService.getHistory.mockResolvedValue([
      { fromStatus: "SENT", toStatus: "SIGNED", changedAt: "2026-01-02T14:30:00", changedBy: null },
    ]);
    setup();
    expect(await screen.findByRole("heading", { name: "Historique" })).toBeInTheDocument();
    expect(await screen.findByText("Statut : Envoyé → Signé")).toBeInTheDocument();
    expect(quoteService.getHistory).toHaveBeenCalledWith("1");
  });

  it("shows the form for an editable quote", async () => {
    quoteService.getById.mockResolvedValue(quote({ status: "SENT" }));
    setup();
    expect(await screen.findByRole("button", { name: "Enregistrer les modifications" })).toBeInTheDocument();
  });

  it("locks a SIGNED quote: message, no form, delete disabled", async () => {
    quoteService.getById.mockResolvedValue(quote({ status: "SIGNED" }));
    setup();
    expect(await screen.findByText("Un devis signé ne peut plus être modifié")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Enregistrer les modifications" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Supprimer ce devis" })).toBeDisabled();
  });

  it("locks a CANCELLED quote for edit but still allows delete", async () => {
    quoteService.getById.mockResolvedValue(quote({ status: "CANCELLED" }));
    setup();
    expect(await screen.findByText("Un devis annulé ne peut plus être modifié")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Enregistrer les modifications" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Supprimer ce devis" })).toBeEnabled();
  });

  it("ignores a stale response when the id changes", async () => {
    let resolveOld;
    quoteService.getById
      .mockReturnValueOnce(new Promise((r) => (resolveOld = r)))
      .mockResolvedValueOnce(quote({ id: 2, title: "Newer" }));
    const router = setup("/quotes/1/edit");
    await act(() => router.navigate("/quotes/2/edit"));
    expect(await screen.findByDisplayValue("Newer")).toBeInTheDocument();

    await act(async () => resolveOld(quote({ id: 1, title: "Older" })));

    await waitFor(() => expect(screen.queryByDisplayValue("Older")).not.toBeInTheDocument());
    expect(screen.getByDisplayValue("Newer")).toBeInTheDocument();
  });

  it("keeps delete disabled for a CANCELLED quote that was signed once, focusable with its reason", async () => {
    quoteService.getById.mockResolvedValue(quote({ status: "CANCELLED", signedAt: "2026-01-02T10:00:00" }));
    setup();
    expect(await screen.findByRole("button", { name: "Supprimer ce devis" })).toBeDisabled();
    expect(screen.getByLabelText("Un devis signé ne peut pas être supprimé")).toHaveAttribute("tabindex", "0");
  });

  it("clears a previous load error when the id changes", async () => {
    quoteService.getById.mockRejectedValueOnce(new Error("404")).mockResolvedValueOnce(quote({ id: 2, title: "Second" }));
    const router = setup("/quotes/1/edit");
    expect(await screen.findByText(/Impossible de charger le devis/)).toBeInTheDocument();
    await act(() => router.navigate("/quotes/2/edit"));
    expect(await screen.findByDisplayValue("Second")).toBeInTheDocument();
    expect(screen.queryByText(/Impossible de charger le devis/)).not.toBeInTheDocument();
  });

  it("starts one extraction only when \"Remplacer\" is clicked twice, and keeps the form locked", async () => {
    quoteService.getById.mockResolvedValue(quote());
    quoteService.extract.mockImplementation((file) => (file ? new Promise(() => {}) : Promise.reject(new Error("no file"))));
    setup();
    await screen.findByRole("button", { name: "Enregistrer les modifications" });
    fireEvent.change(document.querySelector('input[type="file"][accept=".pdf"]'), {
      target: { files: [new File(["x"], "devis.pdf", { type: "application/pdf" })] },
    });
    fireEvent.click(screen.getByRole("button", { name: /Extraire les données/ }));
    const replace = await screen.findByRole("button", { name: "Remplacer" });
    await act(async () => {
      fireEvent.click(replace);
      fireEvent.click(replace);
    });
    expect(quoteService.extract).toHaveBeenCalledOnce();
    expect(screen.getByText(/Extraction en cours/)).toBeInTheDocument();
    expect(document.querySelector("fieldset")).toBeDisabled();
  });
});
