import { useState, useEffect, useRef } from "react";
import { useNavigate, useParams, useBlocker } from "react-router-dom";

import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Snackbar from "@mui/material/Snackbar";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";

import QuoteFormBody from "../components/quote/QuoteFormBody";
import { useQuoteForm } from "../hooks/useQuoteForm";
import { quoteService } from "../services/quoteService";
import { canDeleteQuote, deleteBlockedReason, editBlockedReason } from "../utils/quoteRules";

export default function QuoteEditPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const form = useQuoteForm();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [deleteDialog, setDeleteDialog] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [status, setStatus] = useState(null);
  const [signedAt, setSignedAt] = useState(null);

  const submittingRef = useRef(false);

  const blocker = useBlocker(({ currentLocation, nextLocation }) =>
    !submittingRef.current && form.isDirty && !deleting && currentLocation.pathname !== nextLocation.pathname
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    setStatus(null);
    setSignedAt(null);
    quoteService
      .getById(id)
      .then((quote) => {
        if (cancelled) return;
        setStatus(quote.status);
        setSignedAt(quote.signedAt ?? null);
        const sortedQuote = {
          ...quote,
          days: [...(quote.days ?? [])].sort((a, b) => a.dayNumber - b.dayNumber),
        };
        form.reset(sortedQuote);
        form.setActiveDay(0);
      })
      .catch(() => !cancelled && setLoadError("Impossible de charger le devis. Vérifiez l'URL."))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [id]);

  async function onSubmit(data) {
    form.setSaving(true);
    try {
      const updated = await quoteService.update(id, data);
      submittingRef.current = true;
      navigate(`/quotes/${updated.id}/preview`);
    } catch (err) {
      const msg = err.response?.data?.message ?? "Erreur lors de l'enregistrement.";
      form.showError(msg);
      form.setSaving(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await quoteService.delete(id);
      navigate("/dashboard");
    } catch (err) {
      const msg = err.response?.data?.message ?? "Erreur lors de la suppression.";
      form.showError(msg);
      setDeleting(false);
      setDeleteDialog(false);
    }
  }

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", mt: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (loadError) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">{loadError}</Alert>
      </Box>
    );
  }

  const lockedReason = editBlockedReason(status);
  const deleteReason = deleteBlockedReason({ status, signedAt });

  return (
    <Box component="form" onSubmit={form.handleSubmit(onSubmit)}>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3 }}>
        <Typography variant="h1">Modifier le devis</Typography>
        <Tooltip title={deleteReason ?? ""}>
          <span tabIndex={deleteReason ? 0 : undefined}>
            <Button variant="outlined" color="error" disabled={!canDeleteQuote({ status, signedAt })} onClick={() => setDeleteDialog(true)}>
              Supprimer ce devis
            </Button>
          </span>
        </Tooltip>
      </Box>

      {lockedReason ? (
        <Alert severity="info">{lockedReason}</Alert>
      ) : (
        <QuoteFormBody
          {...form}
          pdfSubtitle="— ou modifier les champs ci-dessous —"
          submitLabel="Enregistrer les modifications"
          onDelete={() => setDeleteDialog(true)}
        />
      )}

      <Dialog open={deleteDialog} onClose={() => setDeleteDialog(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ color: "text.primary" }}>Supprimer ce devis ?</DialogTitle>
        <DialogContent>
          <Typography>
            Cette action est irréversible. Toutes les données du devis (jours, inclusions, hébergements) seront définitivement supprimées.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialog(false)} disabled={deleting}>
            Annuler
          </Button>
          <Button variant="contained" color="error" onClick={handleDelete} disabled={deleting}>
            {deleting ? "Suppression…" : "Supprimer définitivement"}
          </Button>
        </DialogActions>
      </Dialog>

      {form.SnackbarComponent}

      <Dialog open={blocker.state === "blocked"} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ color: "text.primary" }}>Quitter sans enregistrer ?</DialogTitle>
        <DialogContent>
          <Typography>Vos modifications seront perdues si vous quittez cette page.</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => blocker.reset()}>Rester sur la page</Button>
          <Button variant="contained" color="error" onClick={() => blocker.proceed()}>
            Quitter sans enregistrer
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
