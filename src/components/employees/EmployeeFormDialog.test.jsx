import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { AuthProvider } from "../../context/AuthContext.jsx";
import EmployeeFormDialog from "./EmployeeFormDialog";

vi.mock("../../services/userService", () => ({ userService: { create: vi.fn(), update: vi.fn() } }));
import { userService } from "../../services/userService";

beforeEach(() => vi.clearAllMocks());

const setup = (employee = null) =>
  render(
    <AuthProvider>
      <MemoryRouter>
        <EmployeeFormDialog open employee={employee} onSaved={vi.fn()} onClose={vi.fn()} />
      </MemoryRouter>
    </AuthProvider>,
  );

async function fill(user, password, email = "a@b.com") {
  const [first, last, mail, pass] = document.querySelectorAll("input:not([type=checkbox])");
  await user.type(first, "Ann");
  await user.type(last, "Lee");
  if (email) await user.type(mail, email);
  if (password) await user.type(pass, password);
}

describe("EmployeeFormDialog validation", () => {
  it("rejects a 7-character password on create", async () => {
    const user = userEvent.setup();
    setup();
    await fill(user, "1234567");
    await user.click(screen.getByRole("button", { name: "Créer l'employé" }));
    expect(await screen.findByText("Minimum 8 caractères")).toBeInTheDocument();
    expect(userService.create).not.toHaveBeenCalled();
  });

  it("rejects a password longer than 72 characters", async () => {
    const user = userEvent.setup();
    setup();
    await fill(user, "a".repeat(73));
    await user.click(screen.getByRole("button", { name: "Créer l'employé" }));
    expect(await screen.findByText("Maximum 72 caractères")).toBeInTheDocument();
    expect(userService.create).not.toHaveBeenCalled();
  });
});

describe("EmployeeFormDialog server errors", () => {
  it("shows a server field error under the field and no raw toast", async () => {
    userService.create.mockRejectedValue({ response: { status: 400, data: { message: "email: Email déjà utilisé ailleurs" } } });
    const user = userEvent.setup();
    setup();
    await fill(user, "longenough1");
    await user.click(screen.getByRole("button", { name: "Créer l'employé" }));
    expect(await screen.findByText("Email déjà utilisé ailleurs")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});

describe("EmployeeFormDialog native validation", () => {
  it("shows the French email message, not the browser tooltip", async () => {
    const user = userEvent.setup();
    setup();
    await fill(user, "longenough1", "not-an-email");
    await user.click(screen.getByRole("button", { name: "Créer l'employé" }));
    expect(await screen.findByText("Email invalide")).toBeInTheDocument();
    expect(userService.create).not.toHaveBeenCalled();
  });
});
