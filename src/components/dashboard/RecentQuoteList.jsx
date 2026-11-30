import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Paper from "@mui/material/Paper";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import AddIcon from "@mui/icons-material/Add";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import SearchOffIcon from "@mui/icons-material/SearchOff";
import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";
import SwapHorizIcon from "@mui/icons-material/SwapHoriz";
import VisibilityIcon from "@mui/icons-material/Visibility";
import EmptyState from "../shared/EmptyState";
import StatusChip from "../shared/StatusChip";
import { canDeleteQuote, canEditQuote, deleteBlockedReason, editBlockedReason } from "../../utils/quoteRules";
import { formatMoney } from "../../utils/formatData";
import { STATUS_TRANSITIONS } from "../../utils/statusConfig";

const isFinal = (status) => !STATUS_TRANSITIONS[status]?.length;

// quotes is already filtered and paged by the API; `filters` and `pagination` are rendered around the table.
export default function RecentQuotesList({ quotes, scope, onScopeChange, noQuoteYet, filters, pagination, onStatusChange, onView, onEdit, onDelete, onAddNew, onResetFilters }) {

  return (
    <Paper sx={{ borderRadius: 2 }}>
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", px: 3, py: 2, borderBottom: "1px solid", borderColor: "divider" }}>
        <Typography variant="h2" color="text.primary">
          Devis récents
        </Typography>
        <Box sx={{ display: "flex", gap: 1 }}>
          <Button size="small" variant={scope === "mine" ? "contained" : "outlined"} onClick={() => onScopeChange("mine")}>
            Mes devis
          </Button>
          <Button size="small" variant={scope === "all" ? "contained" : "outlined"} onClick={() => onScopeChange("all")}>
            Tous les devis
          </Button>
        </Box>
      </Box>

      {filters}

      {quotes.length === 0 && noQuoteYet ? (
        <EmptyState
          icon={DescriptionOutlinedIcon}
          title="Aucun devis pour l'instant"
          description="Importez le PDF d'un réceptif ou créez un devis pour composer votre première proposition."
          action={{ label: "Créer votre premier devis", startIcon: <AddIcon />, onClick: onAddNew }}
          sx={{ py: 10, border: "1px dashed", borderColor: "divider", borderRadius: 2, m: 2 }}
        />
      ) : quotes.length === 0 ? (
        <EmptyState
          icon={SearchOffIcon}
          title="Aucun devis ne correspond à ce filtre."
          description="Modifiez votre recherche ou le statut sélectionné."
          action={onResetFilters && { label: "Réinitialiser les filtres", variant: "outlined", onClick: onResetFilters }}
        />
      ) : (
        <TableContainer sx={{ borderRadius: 2 }}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Réf</TableCell>
                <TableCell>Voyage</TableCell>
                <TableCell sx={{ display: { xs: "none", sm: "table-cell" } }}>Client</TableCell>
                <TableCell sx={{ display: { xs: "none", sm: "table-cell" } }}>Destination</TableCell>
                <TableCell>Statut</TableCell>
                <TableCell align="right" sx={{ display: { xs: "none", sm: "table-cell" } }}>Prix / pers.</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {quotes.map((quote) => (
                <TableRow key={quote.id} hover>
                  <TableCell sx={{ fontWeight: 600, color: "primary.main" }}>{quote.referenceNumber}</TableCell>
                  <TableCell>{quote.title}</TableCell>
                  <TableCell sx={{ display: { xs: "none", sm: "table-cell" } }}>{quote.clientName}</TableCell>
                  <TableCell sx={{ display: { xs: "none", sm: "table-cell" } }}>{quote.destination}</TableCell>
                  <TableCell>
                    <StatusChip status={quote.status} />
                  </TableCell>
                  <TableCell align="right" sx={{ display: { xs: "none", sm: "table-cell" } }}>{quote.pricePerPerson != null ? formatMoney(quote.pricePerPerson, quote.currency) : "—"}</TableCell>
                  <TableCell align="right">
                    <Box sx={{ display: "flex", gap: 0.5, justifyContent: "flex-end" }}>
                      <Tooltip title="Voir l'aperçu">
                        <IconButton size="small" onClick={() => onView(quote.id)}>
                          <VisibilityIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title={editBlockedReason(quote.status) ?? "Modifier"}>
                        <span tabIndex={canEditQuote(quote.status) ? undefined : 0}>
                          <IconButton size="small" aria-label="Modifier" disabled={!canEditQuote(quote.status)} onClick={() => onEdit(quote.id)}>
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </span>
                      </Tooltip>
                      <Tooltip title={isFinal(quote.status) ? "Statut final" : "Changer le statut"}>
                        <span tabIndex={isFinal(quote.status) ? 0 : undefined}>
                          <IconButton size="small" aria-label="Changer le statut" disabled={isFinal(quote.status)} onClick={() => onStatusChange(quote)}>
                            <SwapHorizIcon fontSize="small" />
                          </IconButton>
                        </span>
                      </Tooltip>
                      <Tooltip title={deleteBlockedReason(quote) ?? "Supprimer"}>
                        <span tabIndex={canDeleteQuote(quote) ? undefined : 0}>
                          <IconButton size="small" aria-label="Supprimer" sx={{ color: "error.main" }} disabled={!canDeleteQuote(quote)} onClick={() => onDelete(quote.id)}>
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </span>
                      </Tooltip>
                    </Box>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {pagination}
    </Paper>
  );
}
