import { useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Divider from "@mui/material/Divider";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";

import AccommodationList from "./AccommodationList";
import CoverImage from "./CoverImage";
import DayTabs from "./DayTabs";
import GeneralInfo from "./GeneralInfo";
import InclusionList from "./InclusionList";
import PaymentConditionList from "./PaymentConditionList";
import PdfUploadZone from "./PdfUploadZone";
import SupplementList from "./SupplementList";
import { listFormErrors } from "../../utils/listFormErrors";

export default function QuoteFormBody({ register, control, errors, setValue, destination, coverImageUrl, dayFields, appendDay, removeDay, inclusionFields, appendInclusion, removeInclusion, paymentFields, appendPayment, removePayment, supplementFields, appendSupplement, removeSupplement, accommodationFields, appendAccommodation, removeAccommodation, extracting, handlePdfExtract, pdfSubtitle, activeDay, setActiveDay, saving, submitLabel, onCancel, onDelete, isDirty, confirmExtract }) {
  const [pendingPdf, setPendingPdf] = useState(null);
  // Never overwrite typed or saved data without asking.
  const requestExtract = (file) => (confirmExtract || isDirty ? setPendingPdf(file) : handlePdfExtract(file));
  const errorList = listFormErrors(errors);

  return (
    <>
      <PdfUploadZone onExtract={requestExtract} loading={extracting} />

      <Dialog open={Boolean(pendingPdf)} onClose={() => setPendingPdf(null)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ color: "text.primary" }}>Remplacer les données du devis ?</DialogTitle>
        <DialogContent>
          <Typography>
            Les informations actuelles seront remplacées par celles du PDF. L'e-mail du client et l'image de couverture sont conservés.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPendingPdf(null)}>Annuler</Button>
          <Button
            variant="contained"
            onClick={() => {
              setPendingPdf(null);
              handlePdfExtract(pendingPdf);
            }}
          >
            Remplacer
          </Button>
        </DialogActions>
      </Dialog>

      <Typography sx={{ textAlign: "center", color: "text.secondary", fontSize: 13, my: 3 }}>{pdfSubtitle}</Typography>

      {/* Locked during extraction: the result would overwrite anything typed meanwhile. */}
      <Box component="fieldset" disabled={extracting} sx={{ border: 0, p: 0, m: 0, minWidth: 0 }}>
        <Paper sx={{ p: 3, mb: 4 }}>
          <GeneralInfo register={register} control={control} errors={errors} />

          <Divider sx={{ my: 4 }} />

          <CoverImage setValue={setValue} destination={destination} currentImageUrl={coverImageUrl} />

          <Divider sx={{ my: 4 }} />

          <DayTabs
            form={{ register, errors }}
            fieldArray={{ fields: dayFields, append: appendDay, remove: removeDay }}
            activeDay={activeDay}
            setActiveDay={setActiveDay}
          />

          <Divider sx={{ my: 4 }} />

          <Box>
            <InclusionList fields={inclusionFields} register={register} errors={errors} append={appendInclusion} remove={removeInclusion} />
            <PaymentConditionList fields={paymentFields} register={register} errors={errors} append={appendPayment} remove={removePayment} />
            <SupplementList fields={supplementFields} register={register} errors={errors} append={appendSupplement} remove={removeSupplement} />
            <AccommodationList fields={accommodationFields} register={register} errors={errors} append={appendAccommodation} remove={removeAccommodation} />
          </Box>

          {errorList.length > 0 && (
            <Alert severity="error" role="status" sx={{ mt: 3 }}>
              Le devis n'a pas été enregistré. À corriger :
              <ul>
                {errorList.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ul>
            </Alert>
          )}

          <Box sx={{ display: "flex", justifyContent: "space-between", mt: 4, pt: 3, borderTop: "1px solid", borderColor: "divider" }}>
            <Box>
              {onDelete && (
                <Button variant="outlined" color="error" onClick={onDelete}>
                  Supprimer ce devis
                </Button>
              )}
            </Box>
            <Box sx={{ display: "flex", gap: 2 }}>
              {onCancel && (
                <Button variant="outlined" onClick={onCancel} disabled={saving}>
                  Annuler
                </Button>
              )}
              <Button type="submit" variant="contained" size="large" disabled={saving}>
                {saving ? "Enregistrement…" : submitLabel}
              </Button>
            </Box>
          </Box>
        </Paper>
      </Box>
    </>
  );
}
