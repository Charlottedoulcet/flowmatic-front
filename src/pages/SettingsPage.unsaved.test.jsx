import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeProvider } from "@mui/material/styles";
import { RouterProvider, createMemoryRouter } from "react-router-dom";
import { afterEach, describe, it, expect, vi } from "vitest";

vi.mock("../services/agencyService", () => ({ agencyService: { getAgency: vi.fn(), updateAgency: vi.fn() } }));
import { agencyService } from "../services/agencyService";
// explicit extension: on case-insensitive filesystems "AuthContext" would resolve to authContext.js
import { AuthProvider } from "../context/AuthContext.jsx";
import theme from "../styles/theme";
import ProtectedRoute from "../routes/ProtectedRoute";
import ProtectedLayout from "../routes/ProtectedLayout";
import SettingsPage from "./SettingsPage";

async function open() {
  localStorage.setItem("token", "jwt");
  localStorage.setItem("user", JSON.stringify({ id: 1, roles: ["ROLE_ADMIN"] }));
  agencyService.getAgency.mockResolvedValue({ name: "Agence", termsAndConditions: "Anciennes CGV" });
  agencyService.updateAgency.mockImplementation(async (payload) => payload);
  const router = createMemoryRouter(
    [
      { element: <ProtectedRoute><ProtectedLayout /></ProtectedRoute>, children: [
        { path: "/settings", element: <SettingsPage /> },
        { path: "/employees", element: <p>Employees page</p> },
      ] },
      { path: "/login", element: <p>Login page</p> },
    ],
    { initialEntries: ["/settings"] },
  );
  render(<ThemeProvider theme={theme}><AuthProvider><RouterProvider router={router} /></AuthProvider></ThemeProvider>);
  return screen.findByRole("textbox", { name: "Conditions générales de vente" });
}
const unloadBlocked = () => !window.dispatchEvent(new Event("beforeunload", { cancelable: true }));
const click = (role, name) => userEvent.click(screen.getByRole(role, { name }));

afterEach(() => vi.restoreAllMocks());

describe("unsaved terms are not lost silently", () => {
  it("leaves freely when nothing changed", async () => {
    await open();
    expect(unloadBlocked()).toBe(false);
    await click("link", "Employés");
    expect(await screen.findByText("Employees page")).toBeInTheDocument();
  });

  it("warns before a reload and before changing page", async () => {
    const terms = await open();
    await userEvent.type(terms, " modifiées");
    expect(unloadBlocked()).toBe(true);
    await click("link", "Employés");
    await click("button", "Rester sur la page");
    expect(terms).toHaveValue("Anciennes CGV modifiées");
    await userEvent.click(await screen.findByRole("link", { name: "Employés" })); // once the dialog has closed
    await click("button", "Quitter sans enregistrer");
    expect(await screen.findByText("Employees page")).toBeInTheDocument();
  });

  it("asks before logout, and staying keeps the session and the text", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    const terms = await open();
    await userEvent.type(terms, "!");
    await click("button", "Déconnexion");
    expect(confirm).toHaveBeenCalledOnce();
    expect(localStorage.getItem("token")).toBe("jwt");
    expect(terms).toHaveValue("Anciennes CGV!");
  });

  it("stops warning once saved", async () => {
    const terms = await open();
    await userEvent.type(terms, "!");
    await click("button", "Sauvegarder les CGV");
    await screen.findByText("CGV sauvegardées");
    expect(unloadBlocked()).toBe(false);
  });
});
