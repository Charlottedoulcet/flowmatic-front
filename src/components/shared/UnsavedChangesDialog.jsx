import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Typography from "@mui/material/Typography";

export default function UnsavedChangesDialog({ blocker }) {
  return (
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
  );
}
