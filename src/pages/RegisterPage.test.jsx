import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, it, expect, vi, beforeEach } from "vitest";
// explicit extension: on case-insensitive filesystems "AuthContext" would resolve to authContext.js
import { AuthProvider } from "../context/AuthContext.jsx";
import RegisterPage from "./RegisterPage";

vi.mock("../services/authService", () => ({ authService: { register: vi.fn() } }));
import { authService } from "../services/authService";

async function fillAndSubmit({ email = "a@b.com", password = "longenough1" } = {}) {
  const user = userEvent.setup();
  await user.type(screen.getByPlaceholderText("ex: Agence Soleil Voyages"), "Agence");
  await user.type(screen.getByPlaceholderText("Charlotte"), "Ann");
  await user.type(screen.getByPlaceholderText("Doulcet"), "Lee");
  if (email) await user.type(screen.getByPlaceholderText("charlotte@agencesoleil.com"), email);
  await user.type(screen.getByPlaceholderText("••••••••"), password);
  await user.click(screen.getByRole("button", { name: "Créer mon agence" }));
}

const setup = () =>
  render(
    <AuthProvider>
      <MemoryRouter>
        <RegisterPage />
      </MemoryRouter>
    </AuthProvider>,
  );

describe("RegisterPage validation", () => {
  beforeEach(() => vi.clearAllMocks());

  it("rejects a 7-character password (server requires 8 to 72)", async () => {
    setup();
    await fillAndSubmit({ password: "1234567" });
    expect(await screen.findByText("Minimum 8 caractères")).toBeInTheDocument();
    expect(authService.register).not.toHaveBeenCalled();
  });

  it("rejects a password longer than 72 characters", async () => {
    setup();
    await fillAndSubmit({ password: "a".repeat(73) });
    expect(await screen.findByText("Maximum 72 caractères")).toBeInTheDocument();
    expect(authService.register).not.toHaveBeenCalled();
  });

  it("accepts an 8-character password", async () => {
    authService.register.mockResolvedValue({ token: "t", userId: 1, roles: [] });
    setup();
    await fillAndSubmit({ password: "12345678" });
    expect(authService.register).toHaveBeenCalled();
  });
});
