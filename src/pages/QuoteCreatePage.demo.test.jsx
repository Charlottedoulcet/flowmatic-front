import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { RouterProvider, createMemoryRouter } from "react-router-dom";
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../services/quoteService", () => ({ quoteService: { create: vi.fn(), extract: vi.fn() } }));
import { quoteService } from "../services/quoteService";
import QuoteCreatePage from "./QuoteCreatePage";

function setup() {
  const router = createMemoryRouter(
    [
      { path: "/quotes/new", element: <QuoteCreatePage /> },
      { path: "/dashboard", element: <div>Dashboard</div> },
    ],
    { initialEntries: ["/quotes/new"] },
  );
  render(<RouterProvider router={router} />);
}

const EXTRACTED = { title: "Bali", days: [{ dayNumber: 1, title: "A", date: null }, { dayNumber: 2, title: "B", date: "samedi" }, { dayNumber: 3, title: "C", date: null }] };

const startDate = () => document.querySelectorAll("input[type=date]")[0];
const dayDate = (day) => screen.getAllByPlaceholderText("ex: samedi 11 avril")[day - 1];

async function extract(user) {
  await user.upload(document.querySelector("input[type=file]"), new File(["%PDF-"], "a.pdf", { type: "application/pdf" }));
  await user.click(screen.getByRole("button", { name: /Extraire les données/ }));
}

describe("QuoteCreatePage pristine form", () => {
  beforeEach(() => vi.clearAllMocks());

  it("leaves without asking when nothing was typed", async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole("button", { name: "Annuler" }));
    expect(screen.getByText("Dashboard")).toBeInTheDocument();
  });

  it("is pristine again once the price is erased", async () => {
    const user = userEvent.setup();
    setup();
    await user.type(screen.getByPlaceholderText("3990"), "5");
    await user.clear(screen.getByPlaceholderText("3990"));
    await user.click(screen.getByRole("button", { name: "Annuler" }));
    expect(screen.getByText("Dashboard")).toBeInTheDocument();
  });

  it("extracts without asking to replace anything", async () => {
    quoteService.extract.mockResolvedValue(EXTRACTED);
    const user = userEvent.setup();
    setup();
    await extract(user);
    expect(screen.queryByText("Remplacer les données du devis ?")).not.toBeInTheDocument();
    expect(quoteService.extract).toHaveBeenCalledTimes(1);
  });
});

describe("QuoteCreatePage day dates", () => {
  beforeEach(() => vi.clearAllMocks());

  async function extracted() {
    quoteService.extract.mockResolvedValue(EXTRACTED);
    const user = userEvent.setup();
    setup();
    await extract(user);
    const replace = screen.queryByRole("button", { name: "Remplacer" });
    if (replace) await user.click(replace);
    await screen.findByRole("tab", { name: "Jour 3" });
    return user;
  }

  it("fills the empty day dates from the start date and follows its changes", async () => {
    await extracted();
    fireEvent.change(startDate(), { target: { value: "2026-05-09" } });
    await waitFor(() => expect(dayDate(1)).toHaveValue("9 mai 2026"));
    expect(dayDate(3)).toHaveValue("11 mai 2026");

    fireEvent.change(startDate(), { target: { value: "2026-06-01" } });
    await waitFor(() => expect(dayDate(3)).toHaveValue("3 juin 2026"));
  });

  it("never overwrites a day date that came from the PDF or was typed", async () => {
    await extracted();
    fireEvent.change(startDate(), { target: { value: "2026-05-09" } });
    await waitFor(() => expect(dayDate(1)).toHaveValue("9 mai 2026"));
    expect(dayDate(2)).toHaveValue("samedi");
  });

  it("renumbers the generated dates when a day is removed", async () => {
    const user = await extracted();
    fireEvent.change(startDate(), { target: { value: "2026-05-09" } });
    await waitFor(() => expect(dayDate(3)).toHaveValue("11 mai 2026"));
    await user.click(screen.getByRole("button", { name: "Supprimer ce jour" }));
    await waitFor(() => expect(dayDate(2)).toHaveValue("10 mai 2026"));
    expect(dayDate(1)).toHaveValue("samedi");
  });
});

describe("QuoteCreatePage unnamed hotels", () => {
  beforeEach(() => vi.clearAllMocks());

  it("names a hotel the PDF leaves unnamed after its category, so the quote can be saved", async () => {
    quoteService.extract.mockResolvedValue({
      title: "Madrid",
      accommodations: [
        { name: null, location: "Ségovie", rating: "4*", displayOrder: 1 },
        { name: null, location: "Avila", rating: null, displayOrder: 2 },
        { name: "VILLA", location: "Madrid", rating: "4*", displayOrder: 3 },
      ],
    });
    const user = userEvent.setup();
    setup();
    await extract(user);
    await waitFor(() => expect(screen.getByDisplayValue("Hôtel 4*")).toBeInTheDocument());
    expect(screen.getByDisplayValue("Hôtel")).toBeInTheDocument();
    expect(screen.getByDisplayValue("VILLA")).toBeInTheDocument();
  });
});

describe("QuoteCreatePage review findings", () => {
  beforeEach(() => vi.clearAllMocks());

  it("never takes a date typed for one day for a generated one", async () => {
    quoteService.extract.mockResolvedValue(EXTRACTED);
    const user = userEvent.setup();
    setup();
    await extract(user);
    await screen.findByRole("tab", { name: "Jour 3" });
    fireEvent.change(startDate(), { target: { value: "2026-05-09" } });
    await waitFor(() => expect(dayDate(3)).toHaveValue("11 mai 2026"));
    fireEvent.change(dayDate(2), { target: { value: "11 mai 2026" } }); // same text as day 3's
    fireEvent.change(startDate(), { target: { value: "2026-06-01" } });
    await waitFor(() => expect(dayDate(3)).toHaveValue("3 juin 2026"));
    expect(dayDate(2)).toHaveValue("11 mai 2026");
  });

  it("keeps the dates of a second PDF even if they match ones generated before", async () => {
    quoteService.extract.mockResolvedValueOnce(EXTRACTED);
    const user = userEvent.setup();
    setup();
    await extract(user);
    await screen.findByRole("tab", { name: "Jour 3" });
    fireEvent.change(startDate(), { target: { value: "2026-05-09" } });
    await waitFor(() => expect(dayDate(1)).toHaveValue("9 mai 2026"));
    quoteService.extract.mockResolvedValueOnce({ title: "Java", startDate: "2026-07-01", days: [{ dayNumber: 1, title: "A", date: "9 mai 2026" }] });
    await extract(user);
    await user.click(screen.getByRole("button", { name: "Remplacer" })); // the form was edited: the app asks first
    await waitFor(() => expect(startDate()).toHaveValue("2026-07-01"));
    expect(dayDate(1)).toHaveValue("9 mai 2026");
  });

  it("opens the closed section that stops the save", async () => {
    quoteService.extract.mockResolvedValue({ ...EXTRACTED, paymentConditions: [{ description: "Annulation sans frais", percentage: null, dueDateDescription: null }] });
    const user = userEvent.setup();
    setup();
    const section = screen.getByRole("button", { name: "Conditions de paiement" });
    await extract(user);
    await screen.findByRole("tab", { name: "Jour 3" });
    expect(section).toHaveAttribute("aria-expanded", "false");

    const save = screen.getByRole("button", { name: "Enregistrer le devis" });
    await user.click(save);
    await waitFor(() => expect(section).toHaveAttribute("aria-expanded", "true"));

    await user.click(section); // closed again by hand: the next attempt reopens it
    await user.click(save);
    await waitFor(() => expect(section).toHaveAttribute("aria-expanded", "true"));
    expect(quoteService.create).not.toHaveBeenCalled();
  });
});
