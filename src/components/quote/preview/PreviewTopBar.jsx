import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Tooltip from "@mui/material/Tooltip";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import EditIcon from "@mui/icons-material/Edit";
import PrintIcon from "@mui/icons-material/Print";
import ShareIcon from "@mui/icons-material/Share";
import StatusChip from "../../shared/StatusChip";
import { canEditQuote, editBlockedReason } from "../../../utils/quoteRules";

export default function PreviewTopbar({ status, showEdit, onShare, onBack, onEdit }) {
  return (
    <Box
      component="header"
      sx={{
        bgcolor: "background.paper",
        borderBottom: "1px solid",
        borderColor: "divider",
        px: { xs: 2, sm: 4 },
        py: 1.5,
        flexWrap: "wrap",
        gap: 1,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        "@media print": { display: "none" },
      }}
    >
      <Button startIcon={<ArrowBackIcon />} onClick={onBack} sx={{ color: "text.secondary", whiteSpace: "nowrap" }}>
        Retour au tableau de bord
      </Button>
      <Box sx={{ display: "flex", gap: 1.5, alignItems: "center", flexWrap: "wrap" }}>
        <Button size="small" variant="outlined" startIcon={<PrintIcon />} onClick={() => window.print()}>
          Télécharger PDF
        </Button>
        {onShare && (
          <Button size="small" variant="outlined" startIcon={<ShareIcon />} onClick={onShare}>
            Partager
          </Button>
        )}
        {showEdit && (
          <Tooltip title={editBlockedReason(status) ?? ""}>
            <span tabIndex={canEditQuote(status) ? undefined : 0}>
              <Button variant="outlined" size="small" startIcon={<EditIcon />} disabled={!canEditQuote(status)} onClick={onEdit}>
                Modifier
              </Button>
            </span>
          </Tooltip>
        )}
        <StatusChip status={status} />
      </Box>
    </Box>
  );
}
