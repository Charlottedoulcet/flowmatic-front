import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { http, HttpResponse } from "msw";
import { describe, it, expect, vi } from "vitest";
import { AuthContext } from "../context/authContext";
import { server } from "../test/server";
import DashboardPage from "./DashboardPage";

const list = { content: [{ id: 1, status: "SENT", referenceNumber: "REF-1" }], totalPages: 1 };
const stats = { total: 1, countByStatus: {}, revenueByCurrency: {} };
const fail = () => new HttpResponse(null, { status: 500 });

const renderPage = () =>
  render(
    <AuthContext.Provider value={{ user: { id: 1 } }}>
      <MemoryRouter><DashboardPage /></MemoryRouter>
    </AuthContext.Provider>,
  );

describe("B9 a failed request does not block the dashboard", () => {
  it.each(["*/quotes/stats", "*/quotes"])("offers a retry when %s fails once", async (path) => {
    server.use(
      http.get("*/quotes/stats", () => HttpResponse.json(stats)),
      http.get("*/quotes", () => HttpResponse.json(list)),
    );
    server.use(http.get(path, fail, { once: true }));
    renderPage();
    await userEvent.click(await screen.findByRole("button", { name: "Réessayer" }));
    expect(await screen.findByText("REF-1")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("keeps the list on screen when a later request fails, and recovers", async () => {
    server.use(
      http.get("*/quotes/stats", () => HttpResponse.json(stats)),
      http.get("*/quotes", ({ request }) =>
        new URL(request.url).searchParams.get("scope") === "all" ? fail() : HttpResponse.json(list)),
    );
    renderPage();
    await userEvent.click(await screen.findByRole("button", { name: "Tous les devis" }));
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(screen.getByText("REF-1")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Mes devis" }));
    await vi.waitFor(() => expect(screen.queryByRole("alert")).not.toBeInTheDocument());
  });
});

describe("stale stats answers", () => {
  it("ignores an old stats failure that arrives after a successful retry", async () => {
    let failOld;
    const oldAnswer = new Promise((resolve) => (failOld = resolve));
    let statsCalls = 0;
    let listCalls = 0;
    server.use(
      http.get("*/quotes/stats", async () => {
        if (++statsCalls > 1) return HttpResponse.json(stats);
        await oldAnswer;
        return fail();
      }),
      http.get("*/quotes", () => (++listCalls > 1 ? HttpResponse.json(list) : fail())),
    );
    renderPage();
    await userEvent.click(await screen.findByRole("button", { name: "Réessayer" }));
    await screen.findByText("REF-1");
    failOld();
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
