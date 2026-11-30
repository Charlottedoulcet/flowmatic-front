import { useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemText from "@mui/material/ListItemText";
import Typography from "@mui/material/Typography";
import { quoteService } from "../../services/quoteService";
import { STATUS_CONFIG } from "../../utils/statusConfig";

const label = (status) => (status ? (STATUS_CONFIG[status]?.label ?? status) : "Création");
const formatDateTime = (iso) => new Date(iso).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" });

// refreshKey: change it (e.g. the quote status) to reload the history.
export default function QuoteHistory({ quoteId, refreshKey }) {
  const [state, setState] = useState({ loading: true, error: false, entries: [] });

  useEffect(() => {
    let cancelled = false;
    quoteService
      .getHistory(quoteId)
      .then((entries) => !cancelled && setState({ loading: false, error: false, entries }))
      .catch(() => !cancelled && setState({ loading: false, error: true, entries: [] }));
    return () => {
      cancelled = true;
    };
  }, [quoteId, refreshKey]);

  return (
    <Box sx={{ mt: 3 }}>
      <Typography variant="h2" sx={{ fontSize: "1.1rem", mb: 1 }}>Historique</Typography>
      {state.loading ? (
        <CircularProgress size={20} />
      ) : state.error ? (
        <Alert severity="error">Impossible de charger l'historique.</Alert>
      ) : state.entries.length === 0 ? (
        <Typography color="text.secondary">Aucun historique pour ce devis.</Typography>
      ) : (
        <List dense disablePadding>
          {state.entries.map((e, i) => (
            <ListItem key={i} disableGutters>
              <ListItemText
                primary={`Statut : ${label(e.fromStatus)} → ${label(e.toStatus)}`}
                secondary={`${formatDateTime(e.changedAt)} · ${e.changedBy ? `${e.changedBy.firstName} ${e.changedBy.lastName}` : "Utilisateur supprimé"}`}
              />
            </ListItem>
          ))}
        </List>
      )}
    </Box>
  );
}
