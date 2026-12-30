import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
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

describe("review: re-extraction on create", () => {
  it("asks before overwriting what was already typed", async () => {
    quoteService.extract.mockResolvedValue(quote({ title: "Extrait" }));
    create();
    await userEvent.type(screen.getByPlaceholderText("ex: Anna Saulnier"), "Correction");
    await extractPdf();
    const dialog = await screen.findByRole("dialog");
    expect(quoteService.extract).not.toHaveBeenCalled();
    await userEvent.click(within(dialog).getByRole("button", { name: "Remplacer" }));
    expect(await screen.findByDisplayValue("Extrait")).toBeInTheDocument();
  });
});

describe("review: accommodation order", () => {
  it("follows displayOrder on load, unnumbered last, and is kept by a plain save", async () => {
    const acc = (name, displayOrder) => ({ name, location: "Lima", displayOrder });
    await edit({ accommodations: [acc("B", 2), acc("C", null), acc("A", 1)] });
    await save();
    await waitFor(() => expect(quoteService.update).toHaveBeenCalled());
    expect(quoteService.update.mock.calls[0][1].accommodations.map((a) => [a.name, a.displayOrder]))
      .toEqual([["A", 1], ["B", 2], ["C", 3]]);
  });
});

describe("review: payment percentage total, same as the backend", () => {
  const payments = (...values) =>
    values.map((percentage) => ({ description: "Acompte", percentage, dueDateDescription: "à la réservation" }));

  it("refuses a total just above 100", async () => {
    await edit({ paymentConditions: payments(50, 50.004) });
    await save();
    expect(await screen.findByRole("status")).toHaveTextContent("pourcentage");
    expect(quoteService.update).not.toHaveBeenCalled();
  });

  it("accepts exactly 100 despite float addition", async () => {
    await edit({ paymentConditions: payments(33.4, 33.3, 33.3) });
    await save();
    await waitFor(() => expect(quoteService.update).toHaveBeenCalled());
  });
});

describe("review: errors are shown on the field itself", () => {
  const acc = { name: "H", location: "Lima" };
  const pay = { description: "Acompte", percentage: 20, dueDateDescription: "à la réservation" };
  it.each([
    ["accommodations", "name", acc, 255],
    ["accommodations", "location", acc, 255],
    ["accommodations", "rating", acc, 50],
    ["accommodations", "description", acc, 5000],
    ["supplements", "description", {}, 500],
    ["inclusions", "description", { included: true }, 5000],
    ["paymentConditions", "description", pay, 500],
    ["paymentConditions", "dueDateDescription", pay, 255],
  ])("%s.%s too long: flagged, value untouched", async (list, field, row, max) => {
    const value = "x".repeat(max + 1);
    await edit({ [list]: [{ ...row, [field]: value }] });
    await save();
    const input = document.querySelector(`[name="${list}.0.${field}"]`);
    await waitFor(() => expect(input).toHaveAttribute("aria-invalid", "true"));
    expect(screen.getByText(`Maximum ${max} caractères`)).toBeInTheDocument();
    expect(input).toHaveValue(value);
    expect(quoteService.update).not.toHaveBeenCalled();
  });
});

describe("review: the form is locked while the PDF is being extracted", () => {
  it.each([
    ["success", (p) => p.resolve(quote({ title: "Extrait" })), "Extrait"],
    ["failure", (p) => p.reject(new Error("boom")), ""],
  ])("blocks typing and saving, then unblocks on %s", async (_, settle, title) => {
    const pending = {};
    quoteService.extract.mockReturnValue(new Promise((resolve, reject) => Object.assign(pending, { resolve, reject })));
    create();
    const input = screen.getByPlaceholderText(/Immersion au Guatemala/);
    await extractPdf();

    expect(input).toBeDisabled();
    expect(screen.getByRole("button", { name: "Enregistrer le devis" })).toBeDisabled();
    await userEvent.type(input, "perdu");
    expect(input).toHaveValue("");

    settle(pending);
    await waitFor(() => expect(input).toBeEnabled());
    expect(input).toHaveValue(title);
    expect(screen.getByRole("button", { name: "Enregistrer le devis" })).toBeEnabled();
  });
});

describe("day dates on a saved quote", () => {
  const dayDate = (n) => screen.getAllByPlaceholderText("ex: samedi 11 avril")[n - 1];
  const startDate = () => document.querySelectorAll("input[type=date]")[0];

  it("fills the date of an added day without touching the start date", async () => {
    await edit({ startDate: "2026-05-10", days: [day(1)] });
    await userEvent.click(screen.getByRole("button", { name: "Ajouter un jour" }));
    await waitFor(() => expect(dayDate(2)).toHaveValue("11 mai 2026"));
  });

  it("follows the start date back to its saved value", async () => {
    await edit({ startDate: "2026-05-10", days: [day(1, { date: "" })] });
    fireEvent.change(startDate(), { target: { value: "2026-06-01" } });
    await waitFor(() => expect(dayDate(1)).toHaveValue("1 juin 2026"));
    fireEvent.change(startDate(), { target: { value: "2026-05-10" } });
    await waitFor(() => expect(dayDate(1)).toHaveValue("10 mai 2026"));
  });
});
