import { useRef } from "react";
import { useNavigate, useBlocker } from "react-router-dom";

import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";

import QuoteFormBody from "../components/quote/QuoteFormBody";
import UnsavedChangesDialog from "../components/shared/UnsavedChangesDialog";
import { useQuoteForm } from "../hooks/useQuoteForm";
import { quoteService } from "../services/quoteService";

export default function QuoteCreatePage() {
  const navigate = useNavigate();
  const form = useQuoteForm();
  const submittingRef = useRef(false);

  const blocker = useBlocker(({ currentLocation, nextLocation }) =>
    !submittingRef.current && form.isDirty && currentLocation.pathname !== nextLocation.pathname
  );

  async function onSubmit(data) {
    form.setSaving(true);
    try {
      const created = await quoteService.create(data);
      submittingRef.current = true;
      navigate(`/quotes/${created.id}/preview`);
    } catch (err) {
      form.handleServerError(err);
      form.setSaving(false);
    }
  }

  return (
    <Box component="form" noValidate onSubmit={(e) => form.handleSubmit(onSubmit)(e)}>
      <Typography variant="h1" color="text.primary" sx={{ mb: 3 }}>
        Nouveau devis
      </Typography>

      <QuoteFormBody
        {...form}
        pdfSubtitle="— ou créer manuellement —"
        submitLabel="Enregistrer le devis"
        onCancel={() => navigate("/dashboard")}
      />

      {form.SnackbarComponent}

      <UnsavedChangesDialog blocker={blocker} />
    </Box>
  );
}
