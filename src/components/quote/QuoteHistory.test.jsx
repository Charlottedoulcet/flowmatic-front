import { render, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, it, expect } from "vitest";
import { server } from "../../test/server";
import QuoteHistory from "./QuoteHistory";

const entries = [
  { fromStatus: null, toStatus: "PENDING", changedAt: "2026-01-01T09:00:00", changedBy: { id: 1, firstName: "Alice", lastName: "Dupont" } },
  { fromStatus: "PENDING", toStatus: "SENT", changedAt: "2026-01-02T14:30:00", changedBy: null },
];

const serve = (body) => server.use(http.get("*/quotes/1/history", () => HttpResponse.json(body)));

describe("QuoteHistory", () => {
  it("lists entries oldest first with French date/time, French labels and author", async () => {
    serve(entries);
    render(<QuoteHistory quoteId={1} />);

    const items = await screen.findAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent("Statut : Création → En attente");
    expect(items[0]).toHaveTextContent(/01\/01\/2026.*09:00/);
    expect(items[0]).toHaveTextContent("Alice Dupont");
    expect(items[1]).toHaveTextContent("Statut : En attente → Envoyé");
    expect(items[1]).toHaveTextContent(/02\/01\/2026.*14:30/);
  });

  it("shows a placeholder when the author was deleted", async () => {
    serve(entries);
    render(<QuoteHistory quoteId={1} />);
    expect(await screen.findByText(/Utilisateur supprimé/)).toBeInTheDocument();
  });

  it("shows the empty state", async () => {
    serve([]);
    render(<QuoteHistory quoteId={1} />);
    expect(await screen.findByText("Aucun historique pour ce devis.")).toBeInTheDocument();
  });

  it("shows an error message when loading fails", async () => {
    server.use(http.get("*/quotes/1/history", () => new HttpResponse(null, { status: 500 })));
    render(<QuoteHistory quoteId={1} />);
    expect(await screen.findByText("Impossible de charger l'historique.")).toBeInTheDocument();
  });

  it("reloads when the quote status changes", async () => {
    let calls = 0;
    server.use(http.get("*/quotes/1/history", () => {
      calls += 1;
      return HttpResponse.json(calls === 1 ? [entries[0]] : entries);
    }));
    const { rerender } = render(<QuoteHistory quoteId={1} refreshKey="PENDING" />);
    expect(await screen.findAllByRole("listitem")).toHaveLength(1);

    rerender(<QuoteHistory quoteId={1} refreshKey="SENT" />);

    await waitFor(() => expect(screen.getAllByRole("listitem")).toHaveLength(2));
    expect(calls).toBe(2);
  });
});
