import { http, HttpResponse } from "msw";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { server } from "../test/server";
import { publicQuote } from "../test/publicQuoteFixture";

describe("router: /p/:token", () => {
  it("is reachable by a visitor with no session (no redirect to /login, no auth provider)", async () => {
    server.use(http.get("*/api/public/quotes/:token", () => HttpResponse.json(publicQuote)));
    window.history.pushState({}, "", "/p/visitor-token");
    vi.resetModules();
    const { router } = await import("./router");
    const { RouterProvider } = await import("react-router-dom");

    render(<RouterProvider router={router} />);

    expect(await screen.findByText("Safari au Kenya")).toBeInTheDocument();
    expect(window.location.pathname).toBe("/p/visitor-token");
    router.dispose();
  });
});
