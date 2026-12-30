import { render, screen, act } from "@testing-library/react";
import { RouterProvider } from "react-router-dom";
import { describe, it, expect, vi } from "vitest";
// explicit extension: on case-insensitive filesystems "AuthContext" would resolve to authContext.js
import { AuthProvider } from "../context/AuthContext.jsx";

// Pages and layout are irrelevant here: only the redirects are under test.
vi.mock("../pages/LoginPage", () => ({ default: () => <div>Login page</div> }));
vi.mock("../pages/RegisterPage", () => ({ default: () => <div>Register page</div> }));
vi.mock("../pages/DashboardPage", () => ({ default: () => <div>Dashboard page</div> }));
vi.mock("../pages/EmployeesPage", () => ({ default: () => <div>Employees page</div> }));
vi.mock("./ProtectedLayout", async () => {
  const { Outlet } = await import("react-router-dom");
  return { default: () => <Outlet /> };
});
import { router } from "./router";

async function visit(path, { authenticated, roles = ["ROLE_EMPLOYEE"] }) {
  if (authenticated) {
    localStorage.setItem("token", "jwt");
    localStorage.setItem("user", JSON.stringify({ id: 1, roles }));
  }
  await act(() => router.navigate(path));
  render(
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>,
  );
}

describe("router redirects", () => {
  it.each(["/login", "/register", "/"])("sends an authenticated user from %s to the dashboard", async (path) => {
    await visit(path, { authenticated: true });
    expect(await screen.findByText("Dashboard page")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/dashboard");
  });

  it("sends an authenticated admin-only user to /employees (no dashboard)", async () => {
    await visit("/login", { authenticated: true, roles: ["ROLE_ADMIN"] });
    expect(await screen.findByText("Employees page")).toBeInTheDocument();
  });

  it("sends an authenticated admin-only user from / to /employees", async () => {
    await visit("/", { authenticated: true, roles: ["ROLE_ADMIN"] });
    expect(await screen.findByText("Employees page")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/employees");
  });

  it("still shows the login form to a visitor, and sends / to /login", async () => {
    await visit("/login", { authenticated: false });
    expect(await screen.findByText("Login page")).toBeInTheDocument();
    await act(() => router.navigate("/"));
    expect(router.state.location.pathname).toBe("/login");
  });

  it.each([true, false])("shows a French 404 on an unknown path without redirecting (authenticated=%s)", async (authenticated) => {
    await visit("/nonexistent-xyz", { authenticated });
    expect(await screen.findByText("Page introuvable")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Page introuvable" })).toBeInTheDocument();
    expect(screen.getByText(/Pas de panique/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Retour à l'accueil" })).toHaveAttribute("href", "/");
    expect(router.state.location.pathname).toBe("/nonexistent-xyz");
  });
});

describe("B10 admin-only accounts have no dashboard", () => {
  it.each(["/dashboard", "/quotes/new"])("redirects an admin-only user from %s to /employees", async (path) => {
    await visit(path, { authenticated: true, roles: ["ROLE_ADMIN"] });
    expect(await screen.findByText("Employees page")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/employees");
  });
});

describe("router scrolling", () => {
  it("opens a new page at the top", async () => {
    const scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    await visit("/login", { authenticated: false });
    scrollTo.mockClear();
    await act(() => router.navigate("/register"));
    expect(scrollTo).toHaveBeenCalledWith(0, 0);
    scrollTo.mockRestore();
  });
});
