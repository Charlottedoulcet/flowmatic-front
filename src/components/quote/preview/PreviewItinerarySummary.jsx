import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import SectionTitle from "./SectionTitle";
import { formatDate } from "../../../utils/formatData";

// day.date is free text (e.g. "samedi 11 avril"): only strict, valid ISO dates are formatted
function displayDayDate(value) {
  if (!value) return "—";
  const isIso = /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
  return isIso ? formatDate(value) : value;
}

export default function PreviewItinerarySummary({ days }) {
  if (!days?.length) return null;

  const sortedDays = [...days].sort((a, b) => a.dayNumber - b.dayNumber);

  return (
    <Box component="section" sx={{ mb: 4 }}>
      <SectionTitle>Itinéraire en bref</SectionTitle>
      <TableContainer component={Paper} sx={{ "@media print": { boxShadow: "none", borderRadius: 0 } }}>
        <Table>
          <TableHead sx={{ bgcolor: "grey.200", printColorAdjust: "exact", "& th": { color: "text.primary", fontWeight: 600 } }}>
            <TableRow>
              <TableCell sx={{ width: "56px" }}>Jour</TableCell>
              <TableCell sx={{ width: "140px", whiteSpace: "nowrap" }}>Date</TableCell>
              <TableCell>Programme</TableCell>
              <TableCell sx={{ width: "160px" }}>Nuit</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {sortedDays.map((day) => (
              <TableRow key={day.dayNumber}>
                <TableCell>
                  <Typography sx={{ color: "secondary.main", fontWeight: 700, fontSize: "13px" }}>J{day.dayNumber}</Typography>
                </TableCell>
                <TableCell sx={{ whiteSpace: "nowrap" }}>{displayDayDate(day.date)}</TableCell>
                <TableCell>{day.summary ?? "—"}</TableCell>
                <TableCell>{day.nightLocation ?? "—"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}
