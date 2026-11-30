import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { server } from "../test/server";
import { publicQuote } from "../test/publicQuoteFixture";
import { publicQuoteService } from "./publicQuoteService";

describe("publicQuoteService.getByToken", () => {
  beforeEach(() => {
    localStorage.setItem("token", "staff-jwt");
    localStorage.setItem("user", "{}");
  });

  it("never sends the staff JWT to the public endpoint", async () => {
    let auth = "unset";
    server.use(http.get("*/api/public/quotes/abc", ({ request }) => {
      auth = request.headers.get("authorization");
      return HttpResponse.json(publicQuote);
    }));

    const data = await publicQuoteService.getByToken("abc");

    expect(data.quote.title).toBe("Safari au Kenya");
    expect(auth).toBeNull();
  });

  it("encodes the token so it cannot change the path", async () => {
    let seen;
    server.use(http.get("*/api/public/quotes/*", ({ request }) => {
      seen = new URL(request.url).pathname;
      return HttpResponse.json(publicQuote);
    }));

    await publicQuoteService.getByToken("a/b?c");

    expect(seen).toBe("/api/public/quotes/a%2Fb%3Fc");
  });

  it("does not log the user out nor redirect, whatever the status", async () => {
    vi.stubGlobal("location", { href: "http://localhost/p/abc" });
    server.use(http.get("*/api/public/quotes/abc", () => new HttpResponse(null, { status: 401 })));

    await expect(publicQuoteService.getByToken("abc")).rejects.toMatchObject({ response: { status: 401 } });

    expect(localStorage.getItem("token")).toBe("staff-jwt");
    expect(window.location.href).toBe("http://localhost/p/abc");
    vi.unstubAllGlobals();
  });
});
