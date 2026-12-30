import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { RouterProvider, createMemoryRouter } from "react-router-dom";
import { describe, it, expect, vi } from "vitest";

vi.mock("../services/quoteService", () => ({ quoteService: { getHistory: vi.fn(() => Promise.resolve([])) } }));
import { AuthContext } from "../context/authContext";
import QuoteCreatePage from "./QuoteCreatePage";
import LoginPage from "./LoginPage";
import RegisterPage from "./RegisterPage";
import EmployeeFormDialog from "../components/employees/EmployeeFormDialog";
import StatusChangeDialog from "../components/dashboard/StatusChangeDialog";
import TermsConditions from "../components/settings/TermsConditions";

const auth = { user: { id: 1 }, login: vi.fn(), logout: vi.fn() };
const wrap = (ui) => render(<AuthContext.Provider value={auth}><RouterProvider router={createMemoryRouter([{ path: "/", element: ui }])} /></AuthContext.Provider>);

// A placeholder is not a name: drop them, then every visible control must still have one.
function expectAllNamed() {
  document.querySelectorAll("[placeholder]").forEach((el) => el.removeAttribute("placeholder"));
  const controls = [...document.querySelectorAll('input:not([type=hidden]):not([type=file]), textarea, button, [role="button"], [role="combobox"]')]
    .filter((el) => !el.closest('[aria-hidden="true"]') && !el.classList.contains("MuiSelect-nativeInput"));
  expect(controls.length).toBeGreaterThan(0);
  const unnamed = controls.filter((el) => {
    try {
      expect(el).toHaveAccessibleName();
      return false;
    } catch {
      return true;
    }
  });
  expect(unnamed.map((el) => el.outerHTML.slice(0, 160))).toEqual([]);
}

describe("B14 every field and button has an accessible name", () => {
  it("quote form, with one row of each list", async () => {
    const router = createMemoryRouter([{ path: "/", element: <QuoteCreatePage /> }]);
    render(<RouterProvider router={router} />);
    for (const section of ["Inclus / Non inclus", "Conditions de paiement", "Suppléments", "Hébergements"]) {
      await userEvent.click(screen.getByRole("button", { name: section }));
    }
    for (const title of ["Ajouter inclus", "Ajouter une condition", "Ajouter un supplément", "Ajouter un hébergement"]) {
      await userEvent.click(screen.getByTitle(title));
    }
    await userEvent.click(screen.getByRole("button", { name: "Ajouter un jour" }));

    for (const label of ["Titre du voyage *", "Date de début *", "Souhaits de voyage", "Titre *", "Repas", "Description de l'inclusion 1", "Pourcentage du paiement 1", "Prix total du supplément 1", "Lieu de l'hébergement 1"]) {
      expect(screen.getByLabelText(label)).toBeInTheDocument();
    }
    for (const name of ["Supprimer l'inclusion 1", "Supprimer la condition de paiement 1", "Supprimer le supplément 1", "Supprimer l'hébergement 1"]) {
      expect(screen.getByRole("button", { name })).toBeInTheDocument();
    }
    expectAllNamed();
  }, 20000);

  it.each([
    ["login", <LoginPage />],
    ["register", <RegisterPage />],
    ["employee dialog", <EmployeeFormDialog open employee={null} onSaved={() => {}} onClose={() => {}} />],
    ["status dialog", <StatusChangeDialog quote={{ id: 1, status: "PENDING" }} onChanged={() => {}} onClose={() => {}} />],
    ["terms", <TermsConditions agency={{}} onUpdate={() => {}} />],
  ])("%s", (_, ui) => {
    wrap(ui);
    expectAllNamed();
  });
});
