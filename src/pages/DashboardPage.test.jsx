import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { http, HttpResponse } from "msw";
import { describe, it, expect } from "vitest";
import { AuthContext } from "../context/authContext";
import { server } from "../test/server";
import DashboardPage from "./DashboardPage";

const q = (id, status, over = {}) => ({
  id, status, referenceNumber: `REF-${id}`, title: `Trip ${id}`, clientName: "C", destination: "D",
  pricePerPerson: 100, createdById: 1, ...over,
});

const emptyStats = { total: 0, countByStatus: {}, revenueByCurrency: {} };

function renderDashboard(quotes, { stats = { ...emptyStats, total: quotes.length }, totalPages = 1 } = {}) {
  const requests = [];
  const statsRequests = [];
  server.use(
    http.get("*/quotes/stats", ({ request }) => {
      statsRequests.push(new URL(request.url).searchParams);
      return HttpResponse.json(stats);
    }),
    http.get("*/quotes", ({ request }) => {
      const params = new URL(request.url).searchParams;
      requests.push(params);
      return HttpResponse.json({
        content: quotes, page: Number(params.get("page")), size: 10, totalElements: quotes.length, totalPages,
      });
    }),
  );
  render(
    <AuthContext.Provider value={{ user: { id: 1 } }}>
      <MemoryRouter><DashboardPage /></MemoryRouter>
    </AuthContext.Provider>,
  );
  return { requests, statsRequests, last: () => requests[requests.length - 1] };
}

describe("DashboardPage", () => {
  it("shows the stat cards from the stats endpoint, revenue per currency", async () => {
    renderDashboard([q(1, "SENT")], {
      stats: { total: 12, countByStatus: { PENDING: 4, SIGNED: 3, PAID: 2 }, revenueByCurrency: { EUR: 1200, USD: 50 } },
    });
    expect((await screen.findByText("Total devis")).parentElement).toHaveTextContent("12");
    expect(screen.getByText("En attente").parentElement).toHaveTextContent("4");
    expect(screen.getByText("Signés").parentElement).toHaveTextContent("5");
    const ca = screen.getByText("CA total").parentElement;
    expect(ca).toHaveTextContent(/1\s?200\s*€/);
    expect(ca).toHaveTextContent(/50\s*USD/);
  });

  it("formats each row price with the row's own currency, EUR when absent", async () => {
    renderDashboard([q(1, "SENT", { currency: "USD", pricePerPerson: 50 }), q(2, "SENT", { pricePerPerson: 100 })]);
    expect(await screen.findByText(/50\sUSD/)).toBeInTheDocument();
    expect(screen.getByText(/100\s€/)).toBeInTheDocument();
  });

  it("shows 0 € revenue when nothing is paid", async () => {
    renderDashboard([q(1, "SENT")]);
    expect((await screen.findByText("CA total")).parentElement).toHaveTextContent(/0\s*€/);
  });

  it("loads my quotes first page by default, and stats for the whole agency", async () => {
    const { requests, statsRequests } = renderDashboard([q(1, "SENT")]);
    await screen.findByText("REF-1");
    expect(requests[0].get("scope")).toBe("mine");
    expect(requests[0].get("page")).toBe("0");
    expect(requests[0].get("size")).toBe("10");
    expect(statsRequests[0].get("scope")).toBe("all");
  });

  it("asks for every agency quote when switching to Tous les devis", async () => {
    const user = userEvent.setup();
    const { last } = renderDashboard([q(1, "SENT")]);
    await screen.findByText("REF-1");
    await user.click(screen.getByRole("button", { name: "Tous les devis" }));
    await waitFor(() => expect(last().get("scope")).toBe("all"));
  });

  it("debounces the search: one request with the full text, back to page 0", async () => {
    const user = userEvent.setup();
    const { requests, last } = renderDashboard([q(1, "SENT")], { totalPages: 3 });
    await screen.findByText("REF-1");
    await user.click(screen.getByRole("button", { name: "Aller à la page 2" }));
    await waitFor(() => expect(last().get("page")).toBe("1"));
    const before = requests.length;
    await user.type(screen.getByRole("textbox", { name: "Rechercher un devis" }), "paris");
    await waitFor(() => expect(last().get("q")).toBe("paris"));
    expect(last().get("page")).toBe("0");
    expect(requests.length).toBe(before + 1);
  });

  it("filters by status with French labels", async () => {
    const user = userEvent.setup();
    const { last } = renderDashboard([q(1, "SENT")]);
    await screen.findByText("REF-1");
    await user.click(screen.getByRole("combobox", { name: "Statut" }));
    await user.click(screen.getByRole("option", { name: "Signé" }));
    await waitFor(() => expect(last().get("status")).toBe("SIGNED"));
  });

  it("paginates with French labels and hides pagination when there is a single page", async () => {
    const user = userEvent.setup();
    const { last } = renderDashboard([q(1, "SENT")], { totalPages: 3 });
    await screen.findByText("REF-1");
    await user.click(screen.getByRole("button", { name: "Page suivante" }));
    await waitFor(() => expect(last().get("page")).toBe("1"));
  });

  it("shows no pagination for a single page", async () => {
    renderDashboard([q(1, "SENT")], { totalPages: 1 });
    await screen.findByText("REF-1");
    expect(screen.queryByRole("button", { name: "Page suivante" })).not.toBeInTheDocument();
  });

  it("says there is no quote yet when the agency has none", async () => {
    renderDashboard([], { stats: emptyStats });
    expect(await screen.findByText("Aucun devis pour l'instant")).toBeInTheDocument();
  });

  it("says nothing matches (not 'no quote yet') when a search finds nothing", async () => {
    const user = userEvent.setup();
    renderDashboard([], { stats: { ...emptyStats, total: 5 } });
    expect(await screen.findByText("Aucun devis ne correspond à ce filtre.")).toBeInTheDocument();
    await user.type(screen.getByRole("textbox", { name: "Rechercher un devis" }), "zzz");
    expect(await screen.findByText("Aucun devis ne correspond à ce filtre.")).toBeInTheDocument();
    expect(screen.queryByText("Aucun devis pour l'instant")).not.toBeInTheDocument();
  });

  it("offers to create the first quote when the agency has none", async () => {
    renderDashboard([], { stats: emptyStats });
    expect(await screen.findByRole("button", { name: "Créer votre premier devis" })).toBeInTheDocument();
  });

  it("offers to reset the filters when they hide every quote, then restores the list", async () => {
    const user = userEvent.setup();
    const { last } = renderDashboard([], { stats: { ...emptyStats, total: 5 } });
    await user.type(await screen.findByRole("textbox", { name: "Rechercher un devis" }), "zzz");
    await waitFor(() => expect(last().get("q")).toBe("zzz"));
    await user.click(await screen.findByRole("button", { name: "Réinitialiser les filtres" }));
    await waitFor(() => expect(last().get("q")).toBeNull());
    expect(screen.getByRole("textbox", { name: "Rechercher un devis" })).toHaveValue("");
  });

  it("does not offer a reset when no filter is active", async () => {
    renderDashboard([], { stats: { ...emptyStats, total: 5 } });
    await screen.findByText("Aucun devis ne correspond à ce filtre.");
    expect(screen.queryByRole("button", { name: "Réinitialiser les filtres" })).not.toBeInTheDocument();
  });

  it("announces the loading state to assistive tech", () => {
    renderDashboard([]);
    expect(screen.getByRole("progressbar", { name: "Chargement" })).toBeInTheDocument();
  });

  it("keeps the search box mounted (and focused) while results reload", async () => {
    const user = userEvent.setup();
    const { last } = renderDashboard([q(1, "SENT")]);
    await screen.findByText("REF-1");
    const box = screen.getByRole("textbox", { name: "Rechercher un devis" });
    await user.type(box, "ab");
    await waitFor(() => expect(last().get("q")).toBe("ab"));
    expect(box).toHaveFocus();
  });

  it("refreshes list and stats after a quote is deleted", async () => {
    const user = userEvent.setup();
    server.use(http.delete("*/quotes/1", () => new HttpResponse(null, { status: 204 })));
    const { requests, statsRequests } = renderDashboard([q(1, "SENT")]);
    await screen.findByText("REF-1");
    await user.click(screen.getByRole("button", { name: "Supprimer" }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Supprimer" }));
    await waitFor(() => expect(requests.length).toBe(2));
    expect(statsRequests.length).toBe(2);
  });

  it.each([
    ["SENT", true, true],
    ["SIGNED", false, false],
    ["PAID", false, false],
    ["CANCELLED", false, true],
  ])("%s: edit enabled=%s, delete enabled=%s", async (status, edit, del) => {
    renderDashboard([q(1, status)]);
    const row = within((await screen.findByText("REF-1")).closest("tr"));
    const check = (name, enabled) =>
      enabled ? expect(row.getByRole("button", { name })).toBeEnabled() : expect(row.getByRole("button", { name })).toBeDisabled();
    check("Modifier", edit);
    check("Supprimer", del);
  });

  it("never lets a once-signed quote be deleted, even when CANCELLED", async () => {
    renderDashboard([q(1, "CANCELLED", { signedAt: "2026-01-02T10:00:00" })]);
    const row = within((await screen.findByText("REF-1")).closest("tr"));
    expect(row.getByRole("button", { name: "Supprimer" })).toBeDisabled();
  });

  it("makes a disabled delete reachable by keyboard with its reason", async () => {
    renderDashboard([q(1, "SIGNED")]);
    const row = within((await screen.findByText("REF-1")).closest("tr"));
    const wrapper = row.getByLabelText("Un devis signé ne peut pas être supprimé");
    expect(wrapper).toHaveAttribute("tabindex", "0");
  });

  it.each([["PAID", true], ["CANCELLED", true], ["SENT", false]])(
    "%s: status-change disabled=%s", async (status, disabled) => {
      renderDashboard([q(1, status)]);
      const row = within((await screen.findByText("REF-1")).closest("tr"));
      const btn = row.getByRole("button", { name: "Changer le statut" });
      if (disabled) expect(btn).toBeDisabled(); else expect(btn).toBeEnabled();
    });

  it("shows each quote price in its own currency, not always euros", async () => {
    renderDashboard([q(1, "PENDING", { pricePerPerson: 1500, currency: "USD" })]);
    expect(await screen.findByText(/1\s?500\s*USD/)).toBeInTheDocument();
  });
});
