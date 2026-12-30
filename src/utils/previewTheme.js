import { createTheme } from "@mui/material/styles";
import baseTheme from "../styles/theme";

// Agency colors override the base palette; no agency colors = base theme.
export function buildPreviewTheme(agency) {
  if (!agency?.primaryColor) return baseTheme;
  return createTheme(baseTheme, {
    palette: {
      primary: { main: agency.primaryColor },
      ...(agency.secondaryColor && { secondary: { main: agency.secondaryColor } }),
    },
  });
}
