import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import InboxIcon from "@mui/icons-material/Inbox";
import EmptyState from "./EmptyState";

describe("EmptyState", () => {
  it("renders the title and the description as a polite status", () => {
    render(<EmptyState icon={InboxIcon} title="Rien ici" description="Ajoutez quelque chose." />);
    expect(screen.getByRole("status")).toHaveTextContent("Rien ici");
    expect(screen.getByText("Ajoutez quelque chose.")).toBeInTheDocument();
  });

  it("renders without description or action", () => {
    render(<EmptyState title="Rien ici" />);
    expect(screen.getByText("Rien ici")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("renders the action button and calls its handler", async () => {
    const onClick = vi.fn();
    render(<EmptyState title="Rien ici" action={{ label: "Ajouter", onClick }} />);
    await userEvent.click(screen.getByRole("button", { name: "Ajouter" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
