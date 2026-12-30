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
import { maxText, requiredText } from "../../utils/formRules";
import ListAccordion from "./ListAccordion";

export default function AccommodationList({ fields, register, errors, append, remove }) {
  return (
    <ListAccordion defaultExpanded={fields.length > 0} error={errors.accommodations}>
      <AccordionSummary expandIcon={<ExpandMoreIcon />}>
        <Typography variant="h3">Hébergements</Typography>
      </AccordionSummary>

      <AccordionDetails>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Nom *</TableCell>
              <TableCell>Lieu *</TableCell>
              <TableCell sx={{ width: 100 }}>Catégorie</TableCell>
              <TableCell>Description</TableCell>
              <TableCell sx={{ width: 48, textAlign: "right" }}>
                <IconButton
                  size="small"
                  title="Ajouter un hébergement"
                  onClick={() =>
                    append({ name: "", location: "", rating: "", description: "", displayOrder: fields.length + 1 })
                  }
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
                <TableCell colSpan={5} sx={{ textAlign: "center", color: "text.secondary", py: 2 }}>
                  Aucun hébergement. Cliquez sur + pour commencer.
                </TableCell>
              </TableRow>
            ) : (
              fields.map((field, index) => (
                <TableRow key={field.id}>
                  <TableCell>
                    <TextField
                      {...register(`accommodations.${index}.name`, requiredText("Le nom de l'hébergement est obligatoire", 255))}
                      error={!!errors.accommodations?.[index]?.name}
                      helperText={errors.accommodations?.[index]?.name?.message}
                      variant="standard"
                      placeholder="Nom"
                      size="small"
                      fullWidth
                      slotProps={{ htmlInput: { "aria-label": `Nom de l'hébergement ${index + 1}` }, input: { disableUnderline: true } }}
                    />
                  </TableCell>
                  <TableCell>
                    <TextField
                      {...register(`accommodations.${index}.location`, requiredText("Le lieu est obligatoire", 255))}
                      error={!!errors.accommodations?.[index]?.location}
                      helperText={errors.accommodations?.[index]?.location?.message}
                      variant="standard"
                      placeholder="Lieu"
                      size="small"
                      fullWidth
                      slotProps={{ htmlInput: { "aria-label": `Lieu de l'hébergement ${index + 1}` }, input: { disableUnderline: true } }}
                    />
                  </TableCell>
                  <TableCell>
                    <TextField
                      {...register(`accommodations.${index}.rating`, maxText(50))}
                      error={!!errors.accommodations?.[index]?.rating}
                      helperText={errors.accommodations?.[index]?.rating?.message}
                      variant="standard"
                      placeholder="ex: 4*"
                      size="small"
                      slotProps={{ htmlInput: { "aria-label": `Catégorie de l'hébergement ${index + 1}` }, input: { disableUnderline: true } }}
                    />
                  </TableCell>
                  <TableCell>
                    <TextField
                      {...register(`accommodations.${index}.description`, maxText(5000))}
                      error={!!errors.accommodations?.[index]?.description}
                      helperText={errors.accommodations?.[index]?.description?.message}
                      variant="standard"
                      placeholder="Description"
                      size="small"
                      fullWidth
                      slotProps={{ htmlInput: { "aria-label": `Description de l'hébergement ${index + 1}` }, input: { disableUnderline: true } }}
                    />
                  </TableCell>
                  <TableCell sx={{ textAlign: "right" }}>
                    <IconButton size="small" color="error" aria-label={`Supprimer l'hébergement ${index + 1}`} onClick={() => remove(index)}>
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
