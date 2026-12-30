import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import DeleteEmployeeDialog from "./DeleteEmployeeDialog";
import { userService } from "../../services/userService";

vi.mock("../../services/userService", () => ({ userService: { delete: vi.fn() } }));

describe("DeleteEmployeeDialog", () => {
  it("shows the mapped message when the request fails without a response", async () => {
    userService.delete.mockRejectedValue({ code: "ERR_NETWORK", request: {} });
    render(<DeleteEmployeeDialog employeeId={1} onDeleted={vi.fn()} onClose={vi.fn()} />);
    await userEvent.click(screen.getByRole("button", { name: "Supprimer" }));
    expect(await screen.findByText("Pas de connexion internet")).toBeInTheDocument();
  });
});
