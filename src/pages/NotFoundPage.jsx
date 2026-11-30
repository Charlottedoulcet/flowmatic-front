import { Link as RouterLink } from "react-router-dom";
import ExploreOffIcon from "@mui/icons-material/ExploreOff";
import EmptyState from "../components/shared/EmptyState";

export default function NotFoundPage() {
  return (
    <main>
      <EmptyState
        icon={ExploreOffIcon}
        title="Page introuvable"
        titleComponent="h1"
        description="Cette page n'existe pas ou a été déplacée. Pas de panique, on vous ramène au départ."
        // "/" redirects to the dashboard (authenticated) or the login page (visitor)
        action={{ label: "Retour à l'accueil", component: RouterLink, to: "/" }}
        sx={{ mt: 12 }}
      />
    </main>
  );
}
