import { useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { PENDING_LIMIT, shareService } from "../../../services/shareService";
import { getErrorMessage } from "../../../utils/getErrorMessage";
import { STATUS_CONFIG } from "../../../utils/statusConfig";

const DEFAULT_DAYS = "30";
const DAYS_ERROR = "Entrez un nombre entier de jours entre 1 et 365";

const isValidDays = (value) => /^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= 365;
const formatDate = (iso) => new Date(iso).toLocaleDateString("fr-FR");

// The backend rejects link creation for these statuses; revoking stays possible.
const NOT_SHAREABLE = {
  PENDING: `Pour partager ce devis, il doit d'abord être marqué comme « ${STATUS_CONFIG.SENT.label} ».`,
  CANCELLED: "Un devis annulé ne peut pas être partagé.",
};

export default function ShareDialog({ quoteId, quoteStatus, open, onClose }) {
  const [status, setStatus] = useState(null); // { active, expiresAt } | null while loading
  const [shareUrl, setShareUrl] = useState(null); // only known right after creation
  const [days, setDays] = useState(DEFAULT_DAYS);
  const [daysError, setDaysError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    let cancelled = false;
    setStatus(null);
    setShareUrl(null);
    setError(null);
    setCopied(false);
    setDays(DEFAULT_DAYS);
    setDaysError(false);
    shareService
      .getStatus(quoteId)
      .then((data) => !cancelled && setStatus(data))
      .catch((err) => !cancelled && setError(getErrorMessage(err)));
    return () => {
      cancelled = true;
    };
  }, [open, quoteId]);

  const run = async (action) => {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (err) {
      setError(getErrorMessage(err));
      // No answer: the server may have applied it anyway, so a shown URL may already be dead.
      if (!err.response) setShareUrl(null);
      // Keep the last known status if this fails too. Bounded, as the dialog is still locked.
      await shareService.getStatus(quoteId, PENDING_LIMIT).then(setStatus).catch(() => {});
    } finally {
      setBusy(false);
    }
  };

  const handleCreate = () => {
    if (!isValidDays(days)) {
      setDaysError(true);
      return;
    }
    setDaysError(false);
    run(async () => {
      const { token, expiresAt } = await shareService.create(quoteId, Number(days));
      setShareUrl(`${window.location.origin}/p/${token}`);
      setStatus({ active: true, expiresAt });
      setCopied(false);
    });
  };

  const handleRevoke = () =>
    run(async () => {
      await shareService.revoke(quoteId);
      setStatus({ active: false, expiresAt: null });
      setShareUrl(null);
    });

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
    } catch {
      setError("Impossible de copier automatiquement : sélectionnez le lien et copiez-le.");
    }
  };

  const active = status?.active;
  const blockedReason = NOT_SHAREABLE[quoteStatus];

  return (
    <Dialog open={open} onClose={busy ? undefined : onClose} fullWidth maxWidth="sm" aria-labelledby="share-dialog-title">
      <DialogTitle id="share-dialog-title">Partager le devis</DialogTitle>
      <DialogContent>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

        {!status && !error && (
          <Box sx={{ display: "flex", justifyContent: "center", py: 3 }}>
            <CircularProgress aria-label="Chargement du lien" />
          </Box>
        )}

        {status && (
          <>
            <Typography sx={{ mb: 2 }}>
              {active ? `Lien actif jusqu'au ${formatDate(status.expiresAt)}` : "Aucun lien actif"}
            </Typography>

            {shareUrl && (
              <Box sx={{ display: "flex", gap: 1, mb: 2 }}>
                <TextField
                  label="Lien à partager"
                  value={shareUrl}
                  size="small"
                  fullWidth
                  slotProps={{ input: { readOnly: true } }}
                />
                <Button variant="contained" onClick={handleCopy} sx={{ whiteSpace: "nowrap" }}>
                  Copier le lien
                </Button>
              </Box>
            )}
            {copied && <Typography role="status" color="success.main" sx={{ mb: 2 }}>Lien copié</Typography>}
            {active && !shareUrl && !blockedReason && (
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Pour des raisons de sécurité, le lien n'est affiché qu'à sa création. Régénérez-en un pour le récupérer :
                l'ancien lien cessera alors de fonctionner.
              </Typography>
            )}

            {blockedReason ? (
              <Alert severity="info">{blockedReason}</Alert>
            ) : (
              <TextField
                label="Durée de validité (jours)"
                type="number"
                size="small"
                value={days}
                onChange={(e) => setDays(e.target.value)}
                error={daysError}
                helperText={daysError ? DAYS_ERROR : "Entre 1 et 365 jours"}
                slotProps={{ htmlInput: { min: 1, max: 365 } }}
                sx={{ mb: 1 }}
              />
            )}
          </>
        )}
      </DialogContent>
      <DialogActions>
        {active && (
          <Button color="error" onClick={handleRevoke} disabled={busy}>Révoquer</Button>
        )}
        {status && !blockedReason && (
          <Button variant="outlined" onClick={handleCreate} disabled={busy}>
            {active ? "Régénérer" : "Créer le lien"}
          </Button>
        )}
        <Button onClick={onClose} disabled={busy}>Fermer</Button>
      </DialogActions>
    </Dialog>
  );
}
