import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { server } from "../test/server";
import { authService } from "./authService";

describe("authService.login", () => {
  it("posts credentials to POST /api/auth/login", async () => {
    server.use(
      http.post("*/api/auth/login", async ({ request }) => {
        const body = await request.json();
        return HttpResponse.json({ token: "jwt", received: body });
      }),
    );

    const data = await authService.login({ email: "a@b.com", password: "secret" });

    expect(data.token).toBe("jwt");
    expect(data.received).toEqual({ email: "a@b.com", password: "secret" });
  });
});
