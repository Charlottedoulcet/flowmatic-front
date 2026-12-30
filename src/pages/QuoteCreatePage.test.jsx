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
    await user.clear(screen.getByPlaceholderText("ex: samedi 11 avril")); // pre-filled from the start date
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
    await user.type(screen.getByPlaceholderText("Nom"), "Casa");
    await user.click(screen.getByRole("button", SUBMIT));

    expect(await screen.findByText("Le lieu est requis (serveur)")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});

describe("QuoteCreatePage client-side rules (same as the server)", () => {
  beforeEach(() => vi.clearAllMocks());

  async function submitWith(over, extra) {
    const user = userEvent.setup();
    setup();
    await fillValid(user, over);
    if (extra) await extra(user);
    await user.click(screen.getByRole("button", SUBMIT));
    return user;
  }

  it("rejects a price of 0", async () => {
    await submitWith({ price: "0" });
    expect(await screen.findByText("Le prix doit être supérieur à 0")).toBeInTheDocument();
    expect(quoteService.create).not.toHaveBeenCalled();
  });

  it("rejects a currency that is not 3 uppercase letters", async () => {
    await submitWith({}, async (user) => {
      await user.clear(screen.getByPlaceholderText("EUR"));
      await user.type(screen.getByPlaceholderText("EUR"), "eur");
    });
    expect(await screen.findByText("La devise doit contenir 3 lettres majuscules (ex : EUR)")).toBeInTheDocument();
    expect(quoteService.create).not.toHaveBeenCalled();
  });

  it("rejects an end date before the start date", async () => {
    await submitWith({ start: "2026-05-20", end: "2026-05-10" });
    expect(await screen.findByText("La date de retour doit être postérieure ou égale à la date de départ")).toBeInTheDocument();
    expect(quoteService.create).not.toHaveBeenCalled();
  });

  it("accepts an end date equal to the start date", async () => {
    quoteService.create.mockResolvedValue({ id: 5 });
    await submitWith({ start: "2026-05-10", end: "2026-05-10" });
    expect(await screen.findByText("Preview")).toBeInTheDocument();
  });

  it.each([0, 1])("rejects a negative supplement price (input %i)", async (i) => {
    await submitWith({}, async (user) => {
      await user.click(screen.getByTitle("Ajouter un supplément"));
      fireEvent.change(screen.getAllByPlaceholderText("0")[i], { target: { value: "-5" } });
    });
    expect(await screen.findByText("Le prix ne peut pas être négatif")).toBeInTheDocument();
    expect(quoteService.create).not.toHaveBeenCalled();
  });
});

describe("QuoteCreatePage French messages instead of browser tooltips", () => {
  beforeEach(() => vi.clearAllMocks());

  async function submitWith(extra) {
    const user = userEvent.setup();
    setup();
    await fillValid(user);
    await extra(user);
    await user.click(screen.getByRole("button", SUBMIT));
  }

  it("shows a French message for an invalid client email", async () => {
    await submitWith((user) => user.type(screen.getByPlaceholderText("ex: anna@email.com"), "nope"));
    expect(await screen.findByText("Adresse email invalide")).toBeInTheDocument();
    expect(quoteService.create).not.toHaveBeenCalled();
  });

  it("shows the French message for 0 participants", async () => {
    await submitWith(async () => fireEvent.change(screen.getByPlaceholderText("3"), { target: { value: "0" } }));
    expect(await screen.findByText("Minimum 1 participant")).toBeInTheDocument();
    expect(quoteService.create).not.toHaveBeenCalled();
  });

  it("rejects a fractional number of participants", async () => {
    await submitWith(async () => fireEvent.change(screen.getByPlaceholderText("3"), { target: { value: "2.5" } }));
    expect(await screen.findByText("Le nombre de participants doit être un entier")).toBeInTheDocument();
    expect(quoteService.create).not.toHaveBeenCalled();
  });

  it("shows a French message for a payment percentage above 100", async () => {
    await submitWith(async (user) => {
      await user.click(screen.getByTitle("Ajouter une condition"));
      await user.type(screen.getByPlaceholderText("Description"), "Acompte");
      fireEvent.change(screen.getByPlaceholderText("20"), { target: { value: "150" } });
    });
    expect(await screen.findByText("Le pourcentage doit être compris entre 0,01 et 100")).toBeInTheDocument();
    expect(quoteService.create).not.toHaveBeenCalled();
  });
});

describe("QuoteCreatePage payment percentage server error", () => {
  it("shows a server error on paymentConditions[0].percentage inline on that row", async () => {
    quoteService.create.mockRejectedValue(err400("paymentConditions[0].percentage: Pourcentage refusé par le serveur"));
    const user = userEvent.setup();
    setup();
    await fillValid(user);
    await user.click(screen.getByTitle("Ajouter une condition"));
    await user.type(screen.getByPlaceholderText("Description"), "Acompte");
    await user.type(screen.getByPlaceholderText("20"), "20");
    await user.type(screen.getByPlaceholderText(/À la réservation/), "à la réservation");
    await user.click(screen.getByRole("button", SUBMIT));

    expect(await screen.findByText("Pourcentage refusé par le serveur")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});

describe("QuoteCreatePage price label", () => {
  it("does not hard-code euros in the price label since the currency is selectable", () => {
    setup();
    expect(screen.getByText("Prix par personne *")).toBeInTheDocument();
  });
});

describe("QuoteCreatePage supplement currency", () => {
  beforeEach(() => vi.clearAllMocks());

  async function submitWithSupplement(user, { currency, changeTo }) {
    quoteService.create.mockResolvedValue({ id: 1 });
    setup();
    await fillValid(user);
    const field = screen.getByPlaceholderText("EUR");
    await user.clear(field);
    await user.type(field, currency);
    await user.click(screen.getByTitle("Ajouter un supplément"));
    await user.type(screen.getByPlaceholderText("Description"), "Extra");
    if (changeTo) {
      await user.clear(field);
      await user.type(field, changeTo);
    }
    await user.click(screen.getByRole("button", SUBMIT));
    return quoteService.create.mock.calls[0]?.[0];
  }

  it("saves a new supplement in the quote currency", async () => {
    const payload = await submitWithSupplement(userEvent.setup(), { currency: "USD" });
    expect(payload.supplements[0].currency).toBe("USD");
  });

  it("makes existing supplements follow a currency changed afterwards", async () => {
    const payload = await submitWithSupplement(userEvent.setup(), { currency: "USD", changeTo: "GBP" });
    expect(payload.supplements[0].currency).toBe("GBP");
  });
});

describe("QuoteCreatePage after PDF extraction without supplements", () => {
  beforeEach(() => vi.clearAllMocks());

  it("still submits when the extracted data has no supplements", async () => {
    quoteService.create.mockResolvedValue({ id: 1 });
    quoteService.extract.mockResolvedValue({
      title: "Voyage", clientName: "Anna", destination: "Guatemala", participantCount: 1,
      startDate: "2026-05-10", endDate: "2026-05-20", pricePerPerson: 1000, currency: "USD",
    });
    const user = userEvent.setup();
    setup();
    await user.upload(document.querySelector("input[type=file]"), new File(["x"], "q.pdf", { type: "application/pdf" }));
    await user.click(screen.getByRole("button", { name: /Extraire les données/ }));
    await screen.findByDisplayValue("Voyage");
    await user.click(screen.getByRole("button", SUBMIT));

    expect(quoteService.create).toHaveBeenCalledTimes(1);
    expect(quoteService.create.mock.calls[0][0].supplements).toEqual([]);
  });
});
