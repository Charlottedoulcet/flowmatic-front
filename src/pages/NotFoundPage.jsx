import { Link as RouterLink } from "react-router-dom";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";

export default function NotFoundPage() {
  return (
    <Box component="main" sx={{ textAlign: "center", mt: 12, px: 2 }}>
      <Typography variant="h4" component="h1" sx={{ fontWeight: 700, mb: 1 }}>
        Page introuvable
      </Typography>
      <Typography sx={{ color: "text.secondary", mb: 3 }}>
        La page que vous cherchez n'existe pas ou a été déplacée.
      </Typography>
      {/* "/" redirects to the dashboard (authenticated) or the login page (visitor) */}
      <Button component={RouterLink} to="/" variant="contained">
        Retour à l'accueil
      </Button>
    </Box>
  );
}
