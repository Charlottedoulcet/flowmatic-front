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

import QuoteHistory from "../components/quote/QuoteHistory";
import QuoteFormBody from "../components/quote/QuoteFormBody";
import { useQuoteForm } from "../hooks/useQuoteForm";
import { quoteService } from "../services/quoteService";
import { canDeleteQuote, deleteBlockedReason, editBlockedReason } from "../utils/quoteRules";
import { getErrorMessage } from "../utils/getErrorMessage";

export default function QuoteEditPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const form = useQuoteForm();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [deleteDialog, setDeleteDialog] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [pendingPdf, setPendingPdf] = useState(null);
  const [status, setStatus] = useState(null);
  const [signedAt, setSignedAt] = useState(null);

  const submittingRef = useRef(false);

  const blocker = useBlocker(({ currentLocation, nextLocation }) =>
    !submittingRef.current && form.isDirty && !deleting && currentLocation.pathname !== nextLocation.pathname
  );

  const { reset, setActiveDay } = form;

  useEffect(() => {
    let cancelled = false;
    // Intentional: reset the page state when navigating to another quote id.
    /* eslint-disable react-hooks/set-state-in-effect */
    setLoading(true);
    setLoadError(null);
    setStatus(null);
    setSignedAt(null);
    /* eslint-enable react-hooks/set-state-in-effect */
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
        reset(sortedQuote);
        setActiveDay(0);
      })
      .catch((err) => !cancelled && setLoadError(`Impossible de charger le devis : ${getErrorMessage(err)}`))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [id, reset, setActiveDay]);

  async function onSubmit(data) {
    form.setSaving(true);
    try {
      const updated = await quoteService.update(id, data);
      submittingRef.current = true;
      navigate(`/quotes/${updated.id}/preview`);
    } catch (err) {
      form.handleServerError(err);
      form.setSaving(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await quoteService.delete(id);
      navigate("/dashboard");
    } catch (err) {
      form.showError(getErrorMessage(err));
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
    <Box component="form" noValidate onSubmit={(e) => form.handleSubmit(onSubmit)(e)}>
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
          handlePdfExtract={setPendingPdf} // confirm before overwriting the saved quote
          pdfSubtitle="— ou modifier les champs ci-dessous —"
          submitLabel="Enregistrer les modifications"
          onDelete={() => setDeleteDialog(true)}
        />
      )}

      <QuoteHistory quoteId={id} refreshKey={status} />

      <Dialog open={Boolean(pendingPdf)} onClose={() => setPendingPdf(null)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ color: "text.primary" }}>Remplacer les données du devis ?</DialogTitle>
        <DialogContent>
          <Typography>
            Les informations actuelles seront remplacées par celles du PDF. L'e-mail du client et l'image de couverture sont conservés.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPendingPdf(null)}>Annuler</Button>
          <Button
            variant="contained"
            onClick={() => {
              setPendingPdf(null);
              form.handlePdfExtract(pendingPdf);
            }}
          >
            Remplacer
          </Button>
        </DialogActions>
      </Dialog>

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
