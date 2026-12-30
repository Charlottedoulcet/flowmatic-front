import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, vi } from "vitest";
import EmployeeTable from "./EmployeeTable";

const employees = [
  { id: 1, firstName: "Me", lastName: "Self", email: "me@x.com", roles: ["ROLE_ADMIN"] },
  { id: 2, firstName: "Other", lastName: "Person", email: "o@x.com", roles: ["ROLE_EMPLOYEE"] },
];
const SELF = "Vous ne pouvez pas supprimer votre propre compte";

describe("EmployeeTable", () => {
  it("disables delete on the current user's own row, with an explanation", async () => {
    const onDelete = vi.fn();
    render(<EmployeeTable employees={employees} currentUserId={1} onEdit={vi.fn()} onDelete={onDelete} />);

    const own = screen.getByRole("button", { name: SELF });
    expect(own).toBeDisabled();
    fireEvent.click(own);
    expect(onDelete).not.toHaveBeenCalled();
  });

  it("keeps delete enabled for other employees", async () => {
    const onDelete = vi.fn();
    render(<EmployeeTable employees={employees} currentUserId={1} onEdit={vi.fn()} onDelete={onDelete} />);

    const others = screen.getAllByRole("button", { name: "Supprimer" });
    expect(others).toHaveLength(1);
    await userEvent.click(others[0]);
    expect(onDelete).toHaveBeenCalledWith(2);
  });

  it("shows a helpful empty state with an add action when there are no employees", async () => {
    const onAdd = vi.fn();
    render(<EmployeeTable employees={[]} onAdd={onAdd} onEdit={vi.fn()} onDelete={vi.fn()} />);
    expect(screen.getByText("Aucun employé pour le moment")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Ajouter un employé" }));
    expect(onAdd).toHaveBeenCalled();
  });
});
