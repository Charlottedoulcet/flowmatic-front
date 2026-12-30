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

const MAX_PRICE = { value: 99999999.99, message: "Le prix ne peut pas dépasser 99 999 999,99" };

export default function SupplementList({ fields, register, errors, append, remove }) {
  return (
    <ListAccordion defaultExpanded={fields.length > 0} error={errors.supplements}>
      <AccordionSummary expandIcon={<ExpandMoreIcon />}>
        <Typography variant="h3">Suppléments</Typography>
      </AccordionSummary>

      <AccordionDetails>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Description</TableCell>
              <TableCell sx={{ width: 130 }}>Prix/pers.</TableCell>
              <TableCell sx={{ width: 130 }}>Prix total</TableCell>
              <TableCell sx={{ width: 48, textAlign: "right" }}>
                <IconButton
                  size="small"
                  title="Ajouter un supplément"
                  onClick={() => append({ description: "", pricePerPerson: "", totalPrice: "" })}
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
                  Aucun supplément. Cliquez sur + pour commencer.
                </TableCell>
              </TableRow>
            ) : (
              fields.map((field, index) => (
                <TableRow key={field.id}>
                  <TableCell>
                    <TextField
                      {...register(`supplements.${index}.description`, requiredText("La description est obligatoire", 500))}
                      error={!!errors.supplements?.[index]?.description}
                      helperText={errors.supplements?.[index]?.description?.message}
                      variant="standard"
                      placeholder="Description"
                      size="small"
                      fullWidth
                      slotProps={{ htmlInput: { "aria-label": `Description du supplément ${index + 1}` }, input: { disableUnderline: true } }}
                    />
                  </TableCell>
                  <TableCell>
                    <TextField
                      type="number"
                      {...register(`supplements.${index}.pricePerPerson`, { valueAsNumber: true, min: { value: 0, message: "Le prix ne peut pas être négatif" }, max: MAX_PRICE })}
                      error={!!errors.supplements?.[index]?.pricePerPerson}
                      helperText={errors.supplements?.[index]?.pricePerPerson?.message}
                      variant="standard"
                      placeholder="0"
                      size="small"
                      slotProps={{ htmlInput: { "aria-label": `Prix par personne du supplément ${index + 1}` }, input: { disableUnderline: true } }}
                      sx={{
                        "& input::-webkit-outer-spin-button, & input::-webkit-inner-spin-button": { display: "none" },
                        "& input[type=number]": { MozAppearance: "textfield" },
                      }}
                    />
                  </TableCell>
                  <TableCell>
                    <TextField
                      type="number"
                      {...register(`supplements.${index}.totalPrice`, { valueAsNumber: true, min: { value: 0, message: "Le prix ne peut pas être négatif" }, max: MAX_PRICE })}
                      error={!!errors.supplements?.[index]?.totalPrice}
                      helperText={errors.supplements?.[index]?.totalPrice?.message}
                      variant="standard"
                      placeholder="0"
                      size="small"
                      slotProps={{ htmlInput: { "aria-label": `Prix total du supplément ${index + 1}` }, input: { disableUnderline: true } }}
                      sx={{
                        "& input::-webkit-outer-spin-button, & input::-webkit-inner-spin-button": { display: "none" },
                        "& input[type=number]": { MozAppearance: "textfield" },
                      }}
                    />
                  </TableCell>
                  <TableCell sx={{ textAlign: "right" }}>
                    <IconButton size="small" color="error" aria-label={`Supprimer le supplément ${index + 1}`} onClick={() => remove(index)}>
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
