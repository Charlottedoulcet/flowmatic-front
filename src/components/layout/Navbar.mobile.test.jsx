import { render, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeProvider } from "@mui/material/styles";
import { MemoryRouter } from "react-router-dom";
import { describe, it, expect, vi } from "vitest";

import { AuthContext } from "../../context/authContext";
import theme from "../../styles/theme";
import Navbar from "./Navbar";

const auth = { user: { id: 1 }, logout: vi.fn(), hasRole: () => true };

describe("mobile drawer", () => {
  it.each(["Tableau de bord", "Nouveau devis", "Employés", "Configuration"])("closes after tapping %s", async (name) => {
    const onClose = vi.fn();
    render(
      <ThemeProvider theme={theme}>
        <AuthContext.Provider value={auth}>
          <MemoryRouter>
            <Navbar mobileOpen onMobileClose={onClose} />
          </MemoryRouter>
        </AuthContext.Provider>
      </ThemeProvider>,
    );
    await userEvent.click(within(document.querySelector(".MuiDrawer-paper")).getByRole("link", { name, hidden: true }));
    expect(onClose).toHaveBeenCalledOnce();
  });
});
