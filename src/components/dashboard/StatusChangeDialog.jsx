import { useState } from "react";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import FormControl from "@mui/material/FormControl";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import QuoteHistory from "../quote/QuoteHistory";
import { useSnackbar } from "../../hooks/useSnackbar";
import { quoteService } from "../../services/quoteService";
import { ALL_STATUSES, STATUS_TRANSITIONS } from "../../utils/statusConfig";
import { getErrorMessage } from "../../utils/getErrorMessage";

export default function StatusChangeDialog({ quote, onChanged, onClose }) {
  // The pick is tied to a quote id, so a new quote prop never keeps a stale, out-of-range value.
  const [picked, setPicked] = useState(null);
  const selected = picked && picked.id === quote?.id ? picked.status : (quote?.status ?? "");
  const [saving, setSaving] = useState(false);
  const { showError, SnackbarComponent } = useSnackbar();

  async function handleConfirm() {
    setSaving(true);
    try {
      const updated = await quoteService.updateStatus(quote.id, selected);
      onChanged(updated);
    } catch (err) {
      showError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={Boolean(quote)} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle sx={{ color: "text.primary" }}>Changer le statut</DialogTitle>
      <DialogContent>
        <FormControl fullWidth sx={{ mt: 1 }}>
          <InputLabel id="new-status-label">Nouveau statut</InputLabel>
          <Select labelId="new-status-label" value={selected} label="Nouveau statut" onChange={(e) => setPicked({ id: quote.id, status: e.target.value })}>
            {ALL_STATUSES.filter((s) => s.value === quote?.status || STATUS_TRANSITIONS[quote?.status]?.includes(s.value)).map((s) => (
              <MenuItem key={s.value} value={s.value}>{s.label}</MenuItem>
            ))}
          </Select>
        </FormControl>
        {quote && <QuoteHistory quoteId={quote.id} refreshKey={quote.status} />}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={saving}>Annuler</Button>
        <Button variant="contained" onClick={handleConfirm}
          disabled={saving || selected === quote?.status}
          startIcon={saving ? <CircularProgress size={16} color="inherit" /> : null}>
          {saving ? "Enregistrement…" : "Confirmer"}
        </Button>
      </DialogActions>
      {SnackbarComponent}
    </Dialog>
  );
}
