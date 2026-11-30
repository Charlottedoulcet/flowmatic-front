import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { RouterProvider, createMemoryRouter } from "react-router-dom";
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../services/quoteService", () => ({ quoteService: { create: vi.fn(), extract: vi.fn() } }));
import { quoteService } from "../services/quoteService";
import QuoteCreatePage from "./QuoteCreatePage";

const err400 = (message) => ({ response: { status: 400, data: { message } } });
const SUBMIT = { name: "Enregistrer le devis" };

function setup() {
  const router = createMemoryRouter(
    [
      { path: "/quotes/new", element: <QuoteCreatePage /> },
      { path: "/quotes/:id/preview", element: <div>Preview</div> },
    ],
    { initialEntries: ["/quotes/new"] },
  );
  render(<RouterProvider router={router} />);
}

async function fillValid(user, over = {}) {
  await user.type(screen.getByPlaceholderText(/Immersion au Guatemala/), "Voyage");
  await user.type(screen.getByPlaceholderText("ex: Anna Saulnier"), "Anna");
  await user.type(screen.getByPlaceholderText("ex: Guatemala & Belize"), "Guatemala");
  const dates = document.querySelectorAll("input[type=date]");
  fireEvent.change(dates[0], { target: { value: over.start ?? "2026-05-10" } });
  fireEvent.change(dates[1], { target: { value: over.end ?? "2026-05-20" } });
  await user.type(screen.getByPlaceholderText("3990"), over.price ?? "1000");
}

describe("QuoteCreatePage server errors", () => {
  beforeEach(() => vi.clearAllMocks());

  it("shows server field errors inline instead of a raw toast", async () => {
    quoteService.create.mockRejectedValue(err400("pricePerPerson: Le prix doit être supérieur à 0, currency: La devise est invalide"));
    const user = userEvent.setup();
    setup();
    await fillValid(user);
    await user.click(screen.getByRole("button", SUBMIT));

    expect(await screen.findByText("Le prix doit être supérieur à 0")).toBeInTheDocument();
    expect(screen.getByText("La devise est invalide")).toBeInTheDocument();
    expect(screen.queryByText(/pricePerPerson/)).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("toasts only the French message for fields not shown in the form", async () => {
    quoteService.create.mockRejectedValue(err400("days[0].dayNumber: Le numéro de jour est invalide"));
    const user = userEvent.setup();
    setup();
    await fillValid(user);
    await user.click(screen.getByRole("button", SUBMIT));

    expect(await screen.findByRole("alert")).toHaveTextContent("Le numéro de jour est invalide");
    expect(screen.queryByText(/dayNumber/)).not.toBeInTheDocument();
  });
});

describe("QuoteCreatePage fields required by the server", () => {
  beforeEach(() => vi.clearAllMocks());

  it("requires the accommodation location", async () => {
    const user = userEvent.setup();
    setup();
    await fillValid(user);
    await user.click(screen.getByTitle("Ajouter un hébergement"));
    expect(screen.getByText("Lieu *")).toBeInTheDocument();
    await user.click(screen.getByRole("button", SUBMIT));

    expect(await screen.findByText("Le lieu est obligatoire")).toBeInTheDocument();
    expect(quoteService.create).not.toHaveBeenCalled();
  });

  it("requires the payment condition description", async () => {
    const user = userEvent.setup();
    setup();
    await fillValid(user);
    await user.click(screen.getByTitle("Ajouter une condition"));
    expect(screen.getByText("Description *")).toBeInTheDocument();
    await user.click(screen.getByRole("button", SUBMIT));

    expect(await screen.findByText("La description est obligatoire")).toBeInTheDocument();
    expect(quoteService.create).not.toHaveBeenCalled();
  });

  it("requires the day date", async () => {
    const user = userEvent.setup();
    setup();
    await fillValid(user);
    await user.click(screen.getByRole("button", { name: "Ajouter un jour" }));
    await user.type(screen.getByPlaceholderText(/Bienvenue au Guatemala/), "Arrivée");
    expect(screen.getByText("Date *")).toBeInTheDocument();
    await user.click(screen.getByRole("button", SUBMIT));

    expect(await screen.findByText("La date du jour est obligatoire")).toBeInTheDocument();
    expect(quoteService.create).not.toHaveBeenCalled();
  });

  it("maps a server error on a nested field to the right row", async () => {
    quoteService.create.mockRejectedValue(err400("accommodations[0].location: Le lieu est requis (serveur)"));
    const user = userEvent.setup();
    setup();
    await fillValid(user);
    await user.click(screen.getByTitle("Ajouter un hébergement"));
    await user.type(screen.getByPlaceholderText("Lieu"), "Antigua");
    await user.click(screen.getByRole("button", SUBMIT));

    expect(await screen.findByText("Le lieu est requis (serveur)")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
