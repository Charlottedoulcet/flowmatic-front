import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { RouterProvider, createMemoryRouter } from "react-router-dom";
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../services/quoteService", () => ({
  quoteService: { getById: vi.fn(), update: vi.fn(), create: vi.fn(), delete: vi.fn(), extract: vi.fn(), getHistory: vi.fn() },
}));
import { quoteService } from "../services/quoteService";
import QuoteCreatePage from "./QuoteCreatePage";
import QuoteEditPage from "./QuoteEditPage";

const day = (n, over = {}) => ({ dayNumber: n, date: `jour ${n}`, title: `Titre ${n}`, ...over });
const quote = (over = {}) => ({
  id: 1, status: "PENDING", title: "Voyage", clientName: "Ann", clientEmail: "ann@example.com", participantCount: 2,
  destination: "Peru", startDate: "2027-03-01", endDate: "2027-03-10", pricePerPerson: 100, currency: "EUR",
  coverImageUrl: "https://img.example/c.jpg", days: [], ...over,
});

function setup(path, element) {
  const router = createMemoryRouter(
    [{ path, element }, { path: "/quotes/:id/preview", element: <p>preview</p> }],
    { initialEntries: [path.replace(":id", "1")] },
  );
  render(<RouterProvider router={router} />);
}
const create = () => setup("/quotes/new", <QuoteCreatePage />);
async function edit(over) {
  quoteService.getById.mockResolvedValue(quote(over));
  setup("/quotes/:id/edit", <QuoteEditPage />);
  await screen.findByDisplayValue("Voyage");
}

const save = () => userEvent.click(screen.getByRole("button", { name: /Enregistrer (le devis|les modifications)/ }));
async function extractPdf() {
  await userEvent.upload(document.querySelector('input[type="file"]'), new File(["x"], "q.pdf", { type: "application/pdf" }));
  await userEvent.click(screen.getByRole("button", { name: /Extraire les données/ }));
}
const dateInput = (name) => document.querySelector(`input[name="${name}"]`);

beforeEach(() => {
  vi.clearAllMocks();
  quoteService.getHistory.mockResolvedValue([]);
  quoteService.update.mockResolvedValue({ id: 1 });
});

describe("B1 extracted dates", () => {
  it.each(["12/03/2027", "2027-02-30", "mars 2027"])("empties %s and warns", async (startDate) => {
    quoteService.extract.mockResolvedValue({ ...quote(), startDate });
    create();
    await extractPdf();
    expect(await screen.findByText(/Date de début non reconnue/)).toBeInTheDocument();
    expect(dateInput("startDate")).toHaveValue("");
    expect(dateInput("endDate")).toHaveValue("2027-03-10");
  });
});

describe("B3 re-extraction on edit", () => {
  const extracted = { title: "Nouveau titre", clientName: "Bob", participantCount: 2, destination: "Peru", startDate: "2027-04-01", endDate: "2027-04-05", pricePerPerson: 200, currency: "EUR", days: [] };

  it("asks before overwriting and does nothing when cancelled", async () => {
    await edit();
    await extractPdf();
    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent(/remplacer/i);
    await userEvent.click(within(dialog).getByRole("button", { name: "Annuler" }));
    expect(quoteService.extract).not.toHaveBeenCalled();
    expect(screen.getByDisplayValue("Voyage")).toBeInTheDocument();
  });

  it("keeps client email and cover image once confirmed", async () => {
    quoteService.extract.mockResolvedValue(extracted);
    await edit();
    await extractPdf();
    await userEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Remplacer" }));
    await screen.findByDisplayValue("Nouveau titre");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    await save();
    await waitFor(() => expect(quoteService.update).toHaveBeenCalled());
    expect(quoteService.update.mock.calls[0][1]).toMatchObject({
      title: "Nouveau titre", clientEmail: "ann@example.com", coverImageUrl: "https://img.example/c.jpg",
    });
  });
});

describe("B4 day numbers", () => {
  it("stay unique and sequential after deleting then adding a day", async () => {
    await edit({ days: [day(1), day(2)] });
    await userEvent.click(screen.getByRole("button", { name: "Supprimer ce jour" }));
    await userEvent.click(screen.getByRole("button", { name: "Ajouter un jour" }));
    await userEvent.type(screen.getAllByPlaceholderText("ex: Bienvenue au Guatemala !").at(-1), "Fin");
    await userEvent.type(screen.getAllByPlaceholderText("ex: samedi 11 avril").at(-1), "lundi");
    await save();
    await waitFor(() => expect(quoteService.update).toHaveBeenCalled());
    expect(quoteService.update.mock.calls[0][1].days.map((d) => [d.dayNumber, d.title])).toEqual([[1, "Titre 2"], [2, "Fin"]]);
  });
});

describe("B5 a failed save is visible", () => {
  it("blocks and shows an error on a day tab that was never opened", async () => {
    await edit({ days: [day(1), day(2, { date: null })] });
    await save();
    expect(await screen.findByRole("status")).toHaveTextContent("Jour 2 : date");
    expect(screen.getByText("La date du jour est obligatoire")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Jour 2" })).toHaveAttribute("aria-selected", "true");
    expect(quoteService.update).not.toHaveBeenCalled();
  });

  it("shows server errors from a hidden day and allows saving again", async () => {
    quoteService.update.mockRejectedValueOnce({
      response: { status: 400, data: { message: "days[1].date: Date refusée, paymentConditionPercentagesWithinHundred: Total refusé" } },
    });
    await edit({ days: [day(1), day(2)] });
    await save();
    const alert = await screen.findByText(/Le devis n'a pas été enregistré/);
    expect(alert.closest('[role="status"]')).toHaveTextContent("Jour 2 : date");
    expect(alert.closest('[role="status"]')).toHaveTextContent("Total refusé");
    expect(screen.getByText("Date refusée")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Jour 2" })).toHaveAttribute("aria-selected", "true");
    await save();
    await waitFor(() => expect(quoteService.update).toHaveBeenCalledTimes(2));
  });
});

describe("B6 front rules mirror the back DTOs", () => {
  const payment = { description: "Acompte", percentage: 20, dueDateDescription: "à la réservation" };
  it.each([
    ["payment without percentage", { paymentConditions: [{ ...payment, percentage: null }] }, "Condition de paiement 1 : pourcentage"],
    ["payment at 0 %", { paymentConditions: [{ ...payment, percentage: 0 }] }, "Condition de paiement 1 : pourcentage"],
    ["payment without due date", { paymentConditions: [{ ...payment, dueDateDescription: null }] }, "Condition de paiement 1 : échéance"],
    ["payments over 100 %", { paymentConditions: [{ ...payment, percentage: 60 }, { ...payment, percentage: 60 }] }, "Condition de paiement 2 : pourcentage"],
    ["accommodation without name", { accommodations: [{ name: "  ", location: "Lima" }] }, "Hébergement 1 : nom"],
    ["supplement without description", { supplements: [{ description: null }] }, "Supplément 1 : description"],
    ["inclusion without description", { inclusions: [{ description: "", included: true }] }, "Inclusion 1 : description"],
  ])("%s is refused before the request", async (_, over, message) => {
    await edit(over);
    await save();
    expect(await screen.findByRole("status")).toHaveTextContent(message);
    expect(quoteService.update).not.toHaveBeenCalled();
  });

  it("fills the fields the user cannot edit (display order, included flag)", async () => {
    await edit({ accommodations: [{ name: "H", location: "Lima", displayOrder: null }], inclusions: [{ description: "Guide", included: null }] });
    await save();
    await waitFor(() => expect(quoteService.update).toHaveBeenCalled());
    const sent = quoteService.update.mock.calls[0][1];
    expect(sent.accommodations[0].displayOrder).toBe(1);
    expect(sent.inclusions[0].included).toBe(false);
  });
});
