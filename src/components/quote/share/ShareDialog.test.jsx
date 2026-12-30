import { http, HttpResponse } from "msw";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { server } from "../../../test/server";
import ShareDialog from "./ShareDialog";

const URL_PATH = "*/api/quotes/7/share-link";
const NONE = { active: false, expiresAt: null, createdAt: null };
const ACTIVE = { active: true, expiresAt: "2026-12-31T10:00:00Z", createdAt: "2026-12-01T10:00:00Z" };

function mockStatus(status) {
  server.use(http.get(URL_PATH, () => HttpResponse.json(status)));
}

function setup() {
  const user = userEvent.setup(); // also installs a clipboard stub
  render(<ShareDialog quoteId={7} open onClose={() => {}} />);
  return user;
}

describe("ShareDialog", () => {
  it("offers to create a link, 30 days by default, when there is none", async () => {
    mockStatus(NONE);
    setup();

    expect(await screen.findByText(/aucun lien actif/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/durée de validité/i)).toHaveValue(30);
    expect(screen.queryByRole("button", { name: "Révoquer" })).not.toBeInTheDocument();
  });

  it("creates the link, then shows the full public URL and copies it", async () => {
    mockStatus(NONE);
    let body;
    server.use(http.post(URL_PATH, async ({ request }) => {
      body = await request.json();
      return HttpResponse.json({ token: "RAW-TOKEN", expiresAt: "2026-12-31T10:00:00Z" }, { status: 201 });
    }));
    const user = setup();

    await user.click(await screen.findByRole("button", { name: "Créer le lien" }));

    const field = await screen.findByLabelText("Lien à partager");
    expect(field).toHaveValue(`${window.location.origin}/p/RAW-TOKEN`);
    expect(body).toEqual({ expiresInDays: 30 });

    await user.click(screen.getByRole("button", { name: "Copier le lien" }));
    expect(await navigator.clipboard.readText()).toBe(`${window.location.origin}/p/RAW-TOKEN`);
    expect(await screen.findByText("Lien copié")).toBeInTheDocument();
  });

  it("sends the expiry typed by the user", async () => {
    mockStatus(NONE);
    let body;
    server.use(http.post(URL_PATH, async ({ request }) => {
      body = await request.json();
      return HttpResponse.json({ token: "T", expiresAt: "2026-12-31T10:00:00Z" }, { status: 201 });
    }));
    const user = setup();

    const days = await screen.findByLabelText(/durée de validité/i);
    await user.clear(days);
    await user.type(days, "7");
    await user.click(screen.getByRole("button", { name: "Créer le lien" }));

    await screen.findByLabelText("Lien à partager");
    expect(body).toEqual({ expiresInDays: 7 });
  });

  it.each(["0", "366", "2.5", ""])("rejects %j days without calling the API", async (value) => {
    mockStatus(NONE);
    let posted = false;
    server.use(http.post(URL_PATH, () => {
      posted = true;
      return HttpResponse.json({}, { status: 201 });
    }));
    const user = setup();

    const days = await screen.findByLabelText(/durée de validité/i);
    await user.clear(days);
    if (value) await user.type(days, value);
    await user.click(screen.getByRole("button", { name: "Créer le lien" }));

    expect(await screen.findByText(/entre 1 et 365/i)).toBeInTheDocument();
    expect(posted).toBe(false);
  });

  it("after a reload shows only metadata: no URL, no copy button, but Régénérer and Révoquer", async () => {
    mockStatus(ACTIVE);
    setup();

    expect(await screen.findByText(/lien actif jusqu'au 31\/12\/2026/i)).toBeInTheDocument();
    expect(screen.queryByLabelText("Lien à partager")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Copier le lien" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Régénérer" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Révoquer" })).toBeInTheDocument();
  });

  it("regenerates: posts again and shows the new URL", async () => {
    mockStatus(ACTIVE);
    server.use(http.post(URL_PATH, () =>
      HttpResponse.json({ token: "NEW-TOKEN", expiresAt: "2027-01-30T10:00:00Z" }, { status: 201 })));
    const user = setup();

    await user.click(await screen.findByRole("button", { name: "Régénérer" }));

    expect(await screen.findByLabelText("Lien à partager")).toHaveValue(`${window.location.origin}/p/NEW-TOKEN`);
  });

  it("revokes: calls DELETE and goes back to the no-link state, dropping the URL", async () => {
    mockStatus(ACTIVE);
    let deleted = false;
    server.use(http.delete(URL_PATH, () => {
      deleted = true;
      return new HttpResponse(null, { status: 204 });
    }));
    const user = setup();

    await user.click(await screen.findByRole("button", { name: "Révoquer" }));

    expect(await screen.findByText(/aucun lien actif/i)).toBeInTheDocument();
    expect(deleted).toBe(true);
    expect(screen.queryByLabelText("Lien à partager")).not.toBeInTheDocument();
  });

  it("shows a French error and keeps the state when creation fails", async () => {
    mockStatus(NONE);
    server.use(http.post(URL_PATH, () => HttpResponse.json({ message: "boom" }, { status: 500 })));
    const user = setup();

    await user.click(await screen.findByRole("button", { name: "Créer le lien" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/une erreur est survenue/i);
    expect(screen.queryByLabelText("Lien à partager")).not.toBeInTheDocument();
  });

  it("shows an error if the link status cannot be loaded", async () => {
    server.use(http.get(URL_PATH, () => HttpResponse.json({}, { status: 500 })));
    setup();

    expect(await screen.findByRole("alert")).toHaveTextContent(/une erreur est survenue/i);
  });

  it.each([
    ["create", "post", "Régénérer", () => HttpResponse.json({ token: "T", expiresAt: ACTIVE.expiresAt }, { status: 201 })],
    ["revoke", "delete", "Révoquer", () => new HttpResponse(null, { status: 204 })],
  ])("cannot be closed while a %s request is pending", async (_, method, button, reply) => {
    mockStatus(ACTIVE);
    let release;
    const pending = new Promise((resolve) => { release = resolve; });
    server.use(http[method](URL_PATH, async () => {
      await pending;
      return reply();
    }));
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<ShareDialog quoteId={7} open onClose={onClose} />);

    await user.click(await screen.findByRole("button", { name: button }));
    const pressEscape = () => fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    pressEscape();

    expect(screen.getByRole("button", { name: "Fermer" })).toBeDisabled();
    expect(onClose).not.toHaveBeenCalled();

    release();
    await waitFor(() => expect(screen.getByRole("button", { name: "Fermer" })).toBeEnabled());
    pressEscape();
    expect(onClose).toHaveBeenCalled();
  });

  it.each([
    ["PENDING", /marqué comme « Envoyé »/],
    ["CANCELLED", /devis annulé ne peut pas être partagé/i],
  ])("offers no link creation for a %s quote and explains why", async (quoteStatus, reason) => {
    mockStatus(NONE);
    render(<ShareDialog quoteId={7} quoteStatus={quoteStatus} open onClose={() => {}} />);

    expect(await screen.findByText(reason)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Créer le lien" })).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/durée de validité/i)).not.toBeInTheDocument();
  });

  it.each(["PENDING", "CANCELLED"])("still revokes an existing link of a %s quote, without regenerating", async (quoteStatus) => {
    mockStatus(ACTIVE);
    server.use(http.delete(URL_PATH, () => new HttpResponse(null, { status: 204 })));
    const user = userEvent.setup();
    render(<ShareDialog quoteId={7} quoteStatus={quoteStatus} open onClose={() => {}} />);

    const revoke = await screen.findByRole("button", { name: "Révoquer" });
    expect(screen.queryByRole("button", { name: "Régénérer" })).not.toBeInTheDocument();
    expect(screen.queryByText(/Régénérez-en un/)).not.toBeInTheDocument();
    await user.click(revoke);

    expect(await screen.findByText(/aucun lien actif/i)).toBeInTheDocument();
  });

  it.each([
    ["create", "post", NONE, ACTIVE, "Créer le lien", /lien actif jusqu'au/i],
    ["revoke", "delete", ACTIVE, NONE, "Révoquer", /aucun lien actif/i],
  ])("reloads the link status when a %s request gets no answer", async (_, method, before, after, button, shown) => {
    mockStatus(before);
    server.use(http[method](URL_PATH, () => {
      mockStatus(after); // the server did apply it, only the answer was lost
      return HttpResponse.error();
    }));
    const user = setup();

    await user.click(await screen.findByRole("button", { name: button }));

    expect(await screen.findByText(shown)).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent(/pas de connexion/i);
    expect(screen.getByRole("button", { name: "Fermer" })).toBeEnabled();
  });

  it("drops the previous URL when a regeneration gets no answer, as it may be dead", async () => {
    mockStatus(ACTIVE);
    let calls = 0;
    server.use(http.post(URL_PATH, () => (++calls === 1
      ? HttpResponse.json({ token: "OLD", expiresAt: ACTIVE.expiresAt }, { status: 201 })
      : HttpResponse.error())));
    const user = setup();
    await user.click(await screen.findByRole("button", { name: "Régénérer" }));
    await screen.findByLabelText("Lien à partager");

    await user.click(screen.getByRole("button", { name: "Régénérer" }));

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(screen.queryByLabelText("Lien à partager")).not.toBeInTheDocument();
  });

  it("does not load anything while closed", async () => {
    let called = false;
    server.use(http.get(URL_PATH, () => {
      called = true;
      return HttpResponse.json(NONE);
    }));
    render(<ShareDialog quoteId={7} open={false} onClose={() => {}} />);

    await waitFor(() => expect(called).toBe(false));
  });
});
