import { render, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { server } from "../../test/server";
import { describe, it, expect, vi, afterEach } from "vitest";
import StatusChangeDialog from "./StatusChangeDialog";

describe("StatusChangeDialog", () => {
  afterEach(() => vi.restoreAllMocks());

  it("shows the quote history so the user sees past changes before picking a status", async () => {
    server.use(http.get("*/quotes/1/history", () => HttpResponse.json([
      { fromStatus: null, toStatus: "PENDING", changedAt: "2026-01-01T09:00:00", changedBy: null },
    ])));
    render(<StatusChangeDialog quote={{ id: 1, status: "PENDING" }} onChanged={() => {}} onClose={() => {}} />);
    expect(await screen.findByText("Statut : Création → En attente")).toBeInTheDocument();
  });

  it("does not hand MUI an out-of-range value when the quote prop changes", () => {
    server.use(http.get("*/quotes/:id/history", () => HttpResponse.json([])));
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { rerender } = render(<StatusChangeDialog quote={{ id: 1, status: "SIGNED" }} onChanged={() => {}} onClose={() => {}} />);
    rerender(<StatusChangeDialog quote={{ id: 2, status: "PENDING" }} onChanged={() => {}} onClose={() => {}} />);
    expect([...err.mock.calls, ...warn.mock.calls].flat().join(" ")).not.toMatch(/out-of-range/);
  });
});
