import { http, HttpResponse } from "msw";
import { act, render, screen } from "@testing-library/react";
import { createMemoryRouter, MemoryRouter, Route, RouterProvider, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { server } from "../test/server";
import { publicQuote } from "../test/publicQuoteFixture";
import PublicQuotePage from "./PublicQuotePage";

const GONE = "Ce lien est invalide ou a expiré.";

function renderPage(token = "tok123") {
  return render(
    <MemoryRouter initialEntries={[`/p/${token}`]}>
      <Routes><Route path="/p/:token" element={<PublicQuotePage />} /></Routes>
    </MemoryRouter>,
  );
}

const respond = (status, body) =>
  server.use(http.get("*/api/public/quotes/:token", () => HttpResponse.json(body ?? {}, { status })));

describe("PublicQuotePage", () => {
  it("renders the shared quote read-only, with the agency branding", async () => {
    respond(200, publicQuote);
    renderPage();

    expect(await screen.findByText("Safari au Kenya")).toBeInTheDocument();
    expect(screen.getByText("Conditions générales de test")).toBeInTheDocument();
    // read-only: no staff controls
    expect(screen.queryByRole("button", { name: /modifier|partager/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/retour au tableau de bord/i)).not.toBeInTheDocument();
  });

  it("requests the token from the URL", async () => {
    let asked;
    server.use(http.get("*/api/public/quotes/:token", ({ params }) => {
      asked = params.token;
      return HttpResponse.json(publicQuote);
    }));
    renderPage("my-token");

    await screen.findByText("Safari au Kenya");
    expect(asked).toBe("my-token");
  });

  it("shows a friendly page on 404, revealing nothing else", async () => {
    respond(404, { status: 404, message: GONE });
    renderPage();

    expect(await screen.findByText(GONE)).toBeInTheDocument();
    expect(screen.queryByText("Safari au Kenya")).not.toBeInTheDocument();
  });

  it("shows a specific message when rate limited (429)", async () => {
    respond(429, { status: 429 });
    renderPage();

    expect(await screen.findByText(/trop de requêtes/i)).toBeInTheDocument();
  });

  it("shows a generic retry message on server errors", async () => {
    respond(500, {});
    renderPage();

    expect(await screen.findByRole("alert")).toHaveTextContent(/réessayez/i);
  });

  it("asks search engines and referrer leaks to stay away, and cleans up on unmount", async () => {
    respond(200, publicQuote);
    const { unmount } = renderPage();
    await screen.findByText("Safari au Kenya");

    expect(document.head.querySelector('meta[name="robots"]')).toHaveAttribute("content", "noindex");
    expect(document.head.querySelector('meta[name="referrer"]')).toHaveAttribute("content", "no-referrer");

    unmount();
    expect(document.head.querySelector('meta[name="robots"]')).toBeNull();
    expect(document.head.querySelector('meta[name="referrer"]')).toBeNull();
  });

  it.each([
    ["quote", 200, publicQuote, "Safari au Kenya"],
    ["error", 404, {}, GONE],
  ])("drops the previous %s when the token changes", async (_, status, body, previous) => {
    server.use(http.get("*/api/public/quotes/:token", ({ params }) =>
      params.token === "first" ? HttpResponse.json(body, { status }) : new Promise(() => {})));
    const router = createMemoryRouter([{ path: "/p/:token", element: <PublicQuotePage /> }], {
      initialEntries: ["/p/first"],
    });
    render(<RouterProvider router={router} />);
    await screen.findByText(previous);

    await act(() => router.navigate("/p/second"));

    expect(screen.queryByText(previous)).not.toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toBeInTheDocument();
  });

  it("sets the meta tags on the error page too", async () => {
    respond(404, {});
    renderPage();
    await screen.findByText(GONE);

    expect(document.head.querySelector('meta[name="robots"]')).toHaveAttribute("content", "noindex");
  });
});
