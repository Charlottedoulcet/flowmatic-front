import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import PreviewTopBar from "./PreviewTopBar";

const setup = (status) => render(<PreviewTopBar status={status} showEdit onBack={() => {}} onEdit={() => {}} />);

describe("PreviewTopBar", () => {
  it.each(["PENDING", "SENT"])("enables Modifier for %s", (status) => {
    setup(status);
    expect(screen.getByRole("button", { name: "Modifier" })).toBeEnabled();
  });

  it.each([["SIGNED", "signé"], ["PAID", "payé"], ["CANCELLED", "annulé"]])(
    "disables Modifier for %s with a keyboard-reachable French reason", (status, adj) => {
      setup(status);
      expect(screen.getByRole("button", { name: "Modifier" })).toBeDisabled();
      expect(screen.getByLabelText(`Un devis ${adj} ne peut plus être modifié`)).toHaveAttribute("tabindex", "0");
    });
});
