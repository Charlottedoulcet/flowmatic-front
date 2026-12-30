import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeProvider } from "@mui/material/styles";
import { RouterProvider, createMemoryRouter } from "react-router-dom";
import { afterEach, describe, it, expect, vi } from "vitest";

vi.mock("../../services/quoteService", () => ({ quoteService: {} }));
// explicit extension: on case-insensitive filesystems "AuthContext" would resolve to authContext.js
import { AuthProvider } from "../../context/AuthContext.jsx";
import theme from "../../styles/theme";
import ProtectedRoute from "../../routes/ProtectedRoute";
import ProtectedLayout from "../../routes/ProtectedLayout";
import QuoteCreatePage from "../../pages/QuoteCreatePage";

function openNewQuote() {
  localStorage.setItem("token", "jwt");
  localStorage.setItem("user", JSON.stringify({ id: 1, roles: ["ROLE_EMPLOYEE"] }));
  const router = createMemoryRouter(
    [
      { element: <ProtectedRoute><ProtectedLayout /></ProtectedRoute>, children: [{ path: "/quotes/new", element: <QuoteCreatePage /> }] },
      { path: "/login", element: <p>Login page</p> },
    ],
    { initialEntries: ["/quotes/new"] },
  );
  render(<ThemeProvider theme={theme}><AuthProvider><RouterProvider router={router} /></AuthProvider></ThemeProvider>);
}
const logout = () => userEvent.click(screen.getByRole("button", { name: "Déconnexion" }));
const answer = (ok) => vi.spyOn(window, "confirm").mockReturnValue(ok);
const clientName = () => screen.getByPlaceholderText("ex: Anna Saulnier");

afterEach(() => vi.restoreAllMocks());

describe("logout with unsaved work", () => {
  it("asks first, and staying keeps the session and the form", async () => {
    const confirm = answer(false);
    openNewQuote();
    await userEvent.type(clientName(), "Ann");
    await logout();
    expect(confirm).toHaveBeenCalledOnce();
    expect(localStorage.getItem("token")).toBe("jwt");
    expect(clientName()).toHaveValue("Ann");
  });

  it("logs out once confirmed", async () => {
    answer(true);
    openNewQuote();
    await userEvent.type(clientName(), "Ann");
    await logout();
    expect(await screen.findByText("Login page")).toBeInTheDocument();
    expect(localStorage.getItem("token")).toBeNull();
  });

  it("does not ask when nothing changed", async () => {
    const confirm = answer(false);
    openNewQuote();
    await logout();
    expect(await screen.findByText("Login page")).toBeInTheDocument();
    expect(confirm).not.toHaveBeenCalled();
  });
});
