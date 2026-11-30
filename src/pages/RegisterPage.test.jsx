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

beforeEach(() => vi.clearAllMocks());

const setup = () =>
  render(
    <AuthProvider>
      <MemoryRouter>
        <RegisterPage />
      </MemoryRouter>
    </AuthProvider>,
  );

describe("RegisterPage validation", () => {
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

describe("RegisterPage server errors", () => {
  it("shows a server field error under the field, without the technical path", async () => {
    authService.register.mockRejectedValue({ response: { status: 400, data: { message: "email: Adresse email invalide côté serveur" } } });
    setup();
    await fillAndSubmit();
    expect(await screen.findByText("Adresse email invalide côté serveur")).toBeInTheDocument();
    expect(screen.queryByText(/email:/)).not.toBeInTheDocument();
  });

  it("keeps the dedicated message for a duplicate email (409)", async () => {
    authService.register.mockRejectedValue({ response: { status: 409, data: {} } });
    setup();
    await fillAndSubmit();
    expect(await screen.findByText("Cette adresse email est déjà utilisée.")).toBeInTheDocument();
  });
});

describe("RegisterPage native validation", () => {
  it("shows the French email message, not the browser tooltip", async () => {
    setup();
    await fillAndSubmit({ email: "not-an-email" });
    expect(await screen.findByText("Adresse email invalide")).toBeInTheDocument();
    expect(authService.register).not.toHaveBeenCalled();
  });
});
