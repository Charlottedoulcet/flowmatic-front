import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
// explicit extension: on case-insensitive filesystems "AuthContext" would resolve to authContext.js
import { AuthProvider } from "../context/AuthContext.jsx";
import { server } from "../test/server";
import LoginPage from "./LoginPage";

const originalLocation = window.location;

beforeEach(() => vi.stubGlobal("location", { href: "http://localhost:3000/login" }));
afterEach(() => vi.stubGlobal("location", originalLocation));

function renderPage() {
  render(
    <AuthProvider>
      <MemoryRouter initialEntries={["/login"]}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/dashboard" element={<div>Dashboard</div>} />
          <Route path="/employees" element={<div>Employees</div>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  );
}

async function submit(password) {
  const user = userEvent.setup();
  await user.type(screen.getByPlaceholderText(/charlotte@/), "a@b.com");
  await user.type(screen.getByPlaceholderText("••••••••"), password);
  await user.click(screen.getByRole("button", { name: "Se connecter" }));
}

describe("LoginPage", () => {
  it("shows the French error on wrong password without reloading the page", async () => {
    server.use(http.post("*/api/auth/login", () => new HttpResponse(null, { status: 401 })));
    renderPage();

    await submit("wrong");

    expect(await screen.findByText("Email ou mot de passe incorrect.")).toBeInTheDocument();
    expect(window.location.href).toBe("http://localhost:3000/login");
    expect(screen.getByRole("button", { name: "Se connecter" })).toBeEnabled();
  });

  it("stores the token and navigates to the dashboard on success", async () => {
    server.use(
      http.post("*/api/auth/login", () =>
        HttpResponse.json({ token: "jwt", userId: 1, firstName: "A", lastName: "B", roles: ["ROLE_EMPLOYEE"] }),
      ),
    );
    renderPage();

    await submit("good");

    expect(await screen.findByText("Dashboard")).toBeInTheDocument();
    expect(localStorage.getItem("token")).toBe("jwt");
  });
});

describe("LoginPage validation", () => {
  it("shows the French email message for a malformed email, not the browser tooltip", async () => {
    renderPage();
    const user = userEvent.setup();
    await user.type(screen.getByPlaceholderText(/charlotte@/), "not-an-email");
    await user.type(screen.getByPlaceholderText("••••••••"), "x");
    await user.click(screen.getByRole("button", { name: "Se connecter" }));
    expect(await screen.findByText("Adresse email invalide")).toBeInTheDocument();
  });
});
