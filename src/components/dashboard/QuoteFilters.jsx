import Box from "@mui/material/Box";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import { ALL_STATUSES } from "../../utils/statusConfig";

export default function QuoteFilters({ search, onSearchChange, status, onStatusChange }) {
  return (
    <Box sx={{ display: "flex", gap: 2, px: 3, py: 2, flexWrap: "wrap" }}>
      <TextField
        size="small"
        label="Rechercher un devis"
        placeholder="Client, e-mail, destination, référence"
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
        sx={{ flex: 1, minWidth: 240 }}
      />
      <TextField
        select
        size="small"
        label="Statut"
        value={status}
        onChange={(e) => onStatusChange(e.target.value)}
        sx={{ minWidth: 180 }}
      >
        <MenuItem value="">Tous les statuts</MenuItem>
        {ALL_STATUSES.map(({ value, label }) => (
          <MenuItem key={value} value={value}>{label}</MenuItem>
        ))}
      </TextField>
    </Box>
  );
}
