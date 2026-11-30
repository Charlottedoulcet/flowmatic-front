import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import "@testing-library/jest-dom/vitest";
import LoginPage from "./LoginPage";
import { authService } from "../services/authService";

vi.mock("../services/authService", () => ({ authService: { login: vi.fn() } }));
vi.mock("../context/useAuth", () => ({ useAuth: () => ({ login: vi.fn() }) }));

async function submit() {
  render(<MemoryRouter><LoginPage /></MemoryRouter>);
  await userEvent.type(screen.getByPlaceholderText(/charlotte@/), "a@b.com");
  await userEvent.type(screen.getByPlaceholderText("••••••••"), "secret");
  await userEvent.click(screen.getByRole("button", { name: "Se connecter" }));
}

describe("LoginPage errors", () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(cleanup);

  it("says credentials are wrong only on 401", async () => {
    authService.login.mockRejectedValue({ response: { status: 401, data: {} } });
    await submit();
    expect(await screen.findByText("Email ou mot de passe incorrect.")).toBeInTheDocument();
  });

  it("reports a network failure instead of wrong credentials", async () => {
    authService.login.mockRejectedValue({ code: "ERR_NETWORK", request: {} });
    await submit();
    expect(await screen.findByText("Pas de connexion internet")).toBeInTheDocument();
    expect(screen.queryByText(/mot de passe incorrect/)).not.toBeInTheDocument();
  });

  it("does not blame the password on a 500", async () => {
    authService.login.mockRejectedValue({ response: { status: 500, data: {} } });
    await submit();
    expect(await screen.findByText("Une erreur est survenue, réessayez")).toBeInTheDocument();
    expect(screen.queryByText(/mot de passe incorrect/)).not.toBeInTheDocument();
  });
});
