import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { describe, it, expect, beforeAll, afterEach, afterAll } from "vitest";
import { AuthContext } from "../context/authContext";
import DashboardPage from "./DashboardPage";

const q = (id, status, over = {}) => ({
  id, status, referenceNumber: `REF-${id}`, title: `Trip ${id}`, clientName: "C", destination: "D",
  pricePerPerson: 100, createdById: 1, ...over,
});

const server = setupServer();
beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function renderDashboard(quotes) {
  server.use(http.get("*/quotes", () => HttpResponse.json(quotes)));
  render(
    <AuthContext.Provider value={{ user: { id: 1 } }}>
      <MemoryRouter><DashboardPage /></MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe("DashboardPage", () => {
  it("computes CA total as price x participantCount for PAID quotes", async () => {
    renderDashboard([q(1, "PAID", { participantCount: 3 }), q(2, "SENT", { participantCount: 5 })]);
    const card = (await screen.findByText("CA total")).parentElement;
    expect(card).toHaveTextContent(/300\s*€/);
  });

  it("falls back to 1 participant when participantCount is missing", async () => {
    renderDashboard([q(1, "PAID")]);
    expect((await screen.findByText("CA total")).parentElement).toHaveTextContent(/100\s*€/);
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
