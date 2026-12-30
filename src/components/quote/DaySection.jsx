import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import DeleteIcon from "@mui/icons-material/Delete";
import FormLabel from "../shared/FormLabel";

export default function DaySection({ index, register, errors, onRemove }) {
  const dayErrors = errors.days?.[index] ?? {};

  return (
    <Box
      sx={{
        bgcolor: "background.default",
        border: "1px solid",
        borderColor: "divider",
        borderRadius: 2,
        p: 2,
        "& .MuiOutlinedInput-root": { bgcolor: "background.paper" },
      }}
    >
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
        <Typography sx={{ fontSize: 14, fontWeight: 700, color: "primary.main" }}>
          Jour {index + 1}
        </Typography>
        <Button size="small" color="error" startIcon={<DeleteIcon />} onClick={onRemove}>
          Supprimer ce jour
        </Button>
      </Box>

      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2 }}>
        <Box>
          <FormLabel htmlFor={`day-${index}-title`}>Titre *</FormLabel>
          <TextField
id={`day-${index}-title`}
            placeholder="ex: Bienvenue au Guatemala !"
            size="small"
            {...register(`days.${index}.title`, { required: "Le titre du jour est obligatoire" })}
            error={!!dayErrors.title}
            helperText={dayErrors.title?.message}
            fullWidth
          />
        </Box>
        <Box>
          <FormLabel htmlFor={`day-${index}-date`}>Date *</FormLabel>
          <TextField
id={`day-${index}-date`}
            placeholder="ex: samedi 11 avril"
            size="small"
            {...register(`days.${index}.date`, { required: "La date du jour est obligatoire" })}
            error={!!dayErrors.date}
            helperText={dayErrors.date?.message}
            fullWidth
          />
        </Box>
        <Box>
          <FormLabel htmlFor={`day-${index}-summary`}>Résumé (tableau itinéraire)</FormLabel>
          <TextField
id={`day-${index}-summary`}
            placeholder="ex: Arrivée, transfert Antigua"
            size="small"
            {...register(`days.${index}.summary`)}
            fullWidth
          />
        </Box>
        <Box>
          <FormLabel htmlFor={`day-${index}-night`}>Nuit à</FormLabel>
          <TextField
id={`day-${index}-night`}
            placeholder="ex: Antigua"
            size="small"
            {...register(`days.${index}.nightLocation`)}
            fullWidth
          />
        </Box>
        <Box sx={{ gridColumn: "1 / -1" }}>
          <FormLabel htmlFor={`day-${index}-description`}>Description narrative</FormLabel>
          <TextField
id={`day-${index}-description`}
            placeholder="Accueil à l'aéroport, route vers Antigua..."
            size="small"
            {...register(`days.${index}.description`)}
            multiline
            rows={4}
            fullWidth
          />
        </Box>
        <Box>
          <FormLabel htmlFor={`day-${index}-accommodation`}>Hébergement (nom)</FormLabel>
          <TextField
id={`day-${index}-accommodation`}
            placeholder="ex: Mesón de María 3*"
            size="small"
            {...register(`days.${index}.accommodationName`)}
            fullWidth
          />
        </Box>
        <Box>
          <FormLabel htmlFor={`day-${index}-accommodation-location`}>Lieu hébergement</FormLabel>
          <TextField
id={`day-${index}-accommodation-location`}
            placeholder="ex: Antigua"
            size="small"
            {...register(`days.${index}.accommodationLocation`)}
            fullWidth
          />
        </Box>
        <Box>
          <FormLabel htmlFor={`day-${index}-room`}>Type de chambre</FormLabel>
          <TextField
id={`day-${index}-room`}
            placeholder="ex: 1 double + 1 simple"
            size="small"
            {...register(`days.${index}.roomType`)}
            fullWidth
          />
        </Box>
        <Box>
          <FormLabel htmlFor={`day-${index}-transport`}>Durée transport</FormLabel>
          <TextField
id={`day-${index}-transport`}
            placeholder="ex: 1h15"
            size="small"
            {...register(`days.${index}.transportDuration`)}
            fullWidth
          />
        </Box>
        <Box>
          <FormLabel htmlFor={`day-${index}-meals`}>Repas</FormLabel>
          <TextField
id={`day-${index}-meals`}
            placeholder="ex: Dîner"
            size="small"
            {...register(`days.${index}.meals`)}
            fullWidth
          />
        </Box>
        <Box sx={{ gridColumn: "1 / -1" }}>
          <FormLabel htmlFor={`day-${index}-included`}>Inclus dans la journée</FormLabel>
          <TextField
id={`day-${index}-included`}
            placeholder="ex: Transfert aéroport, accueil, carte SIM"
            size="small"
            {...register(`days.${index}.includedInDay`)}
            fullWidth
          />
        </Box>
      </Box>
    </Box>
  );
}
