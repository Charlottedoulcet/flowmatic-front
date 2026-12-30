import AccordionDetails from "@mui/material/AccordionDetails";
import AccordionSummary from "@mui/material/AccordionSummary";
import IconButton from "@mui/material/IconButton";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import AddIcon from "@mui/icons-material/Add";
import CloseIcon from "@mui/icons-material/Close";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import { requiredText } from "../../utils/formRules";
import ListAccordion from "./ListAccordion";

const PERCENT_MSG = "Le pourcentage doit être compris entre 0,01 et 100";

// The backend adds BigDecimals exactly, so add scaled integers rather than floats.
// ponytail: exact up to 10 decimals, far beyond what anyone types
const SCALE = 1e10;

const percentageRules = {
  valueAsNumber: true,
  validate: {
    required: (v) => !Number.isNaN(v ?? NaN) || "Le pourcentage est obligatoire",
    range: (v) => (v >= 0.01 && v <= 100) || PERCENT_MSG,
    total: (_, { paymentConditions }) =>
      paymentConditions.reduce((sum, p) => sum + Math.round((p.percentage || 0) * SCALE), 0) <= 100 * SCALE ||
      "La somme des pourcentages ne peut pas dépasser 100",
  },
};

export default function PaymentConditionList({ fields, register, errors, append, remove }) {
  return (
    <ListAccordion defaultExpanded={fields.length > 0} error={errors.paymentConditions}>
      <AccordionSummary expandIcon={<ExpandMoreIcon />}>
        <Typography variant="h3">Conditions de paiement</Typography>
      </AccordionSummary>

      <AccordionDetails>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Description *</TableCell>
              <TableCell sx={{ width: 80 }}>%</TableCell>
              <TableCell>Échéance</TableCell>
              <TableCell sx={{ width: 48, textAlign: "right" }}>
                <IconButton
                  size="small"
                  title="Ajouter une condition"
                  onClick={() => append({ description: "", percentage: "", dueDateDescription: "" })}
                  sx={{ bgcolor: "primary.light", color: "primary.dark", width: 22, height: 22 }}
                >
                  <AddIcon sx={{ fontSize: 14 }} />
                </IconButton>
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {fields.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} sx={{ textAlign: "center", color: "text.secondary", py: 2 }}>
                  Aucune condition. Cliquez sur + pour commencer.
                </TableCell>
              </TableRow>
            ) : (
              fields.map((field, index) => (
                <TableRow key={field.id}>
                  <TableCell>
                    <TextField
                      {...register(`paymentConditions.${index}.description`, requiredText("La description est obligatoire", 500))}
                      error={!!errors.paymentConditions?.[index]?.description}
                      helperText={errors.paymentConditions?.[index]?.description?.message}
                      variant="standard"
                      placeholder="Description"
                      size="small"
                      fullWidth
                      slotProps={{ htmlInput: { "aria-label": `Description du paiement ${index + 1}` }, input: { disableUnderline: true } }}
                    />
                  </TableCell>
                  <TableCell>
                    <TextField
                      type="number"
                      {...register(`paymentConditions.${index}.percentage`, percentageRules)}
                      variant="standard"
                      placeholder="20"
                      size="small"
                      error={!!errors.paymentConditions?.[index]?.percentage}
                      helperText={errors.paymentConditions?.[index]?.percentage?.message}
                      slotProps={{ input: { disableUnderline: true }, htmlInput: { "aria-label": `Pourcentage du paiement ${index + 1}`, min: 0, max: 100 } }}
                    />
                  </TableCell>
                  <TableCell>
                    <TextField
                      {...register(`paymentConditions.${index}.dueDateDescription`, requiredText("La date d'échéance est obligatoire", 255))}
                      error={!!errors.paymentConditions?.[index]?.dueDateDescription}
                      helperText={errors.paymentConditions?.[index]?.dueDateDescription?.message}
                      variant="standard"
                      placeholder="ex: À la réservation *"
                      size="small"
                      fullWidth
                      slotProps={{ htmlInput: { "aria-label": `Échéance du paiement ${index + 1}` }, input: { disableUnderline: true } }}
                    />
                  </TableCell>
                  <TableCell sx={{ textAlign: "right" }}>
                    <IconButton size="small" color="error" aria-label={`Supprimer la condition de paiement ${index + 1}`} onClick={() => remove(index)}>
                      <CloseIcon fontSize="small" />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </AccordionDetails>
    </ListAccordion>
  );
}
