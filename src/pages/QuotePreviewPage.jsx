import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { ThemeProvider, createTheme } from "@mui/material/styles";
import baseTheme from "../styles/theme";
import { useAuth } from "../context/useAuth";
import { agencyService } from "../services/agencyService";
import { quoteService } from "../services/quoteService";
import { getErrorMessage } from "../utils/getErrorMessage";

import PreviewTopbar from "../components/quote/preview/PreviewTopbar";
import PreviewCoverImage from "../components/quote/preview/PreviewCoverImage";
import PreviewInfoGrid from "../components/quote/preview/PreviewInfoGrid";
import PreviewTravelWishes from "../components/quote/preview/PreviewTravelWishes";
import PreviewItinerarySummary from "../components/quote/preview/PreviewItinerarySummary";
import PreviewDayProgram from "../components/quote/preview/PreviewDayProgram";
import PreviewAccommodations from "../components/quote/preview/PreviewAccommodations";
import PreviewInclusions from "../components/quote/preview/PreviewInclusions";
import PreviewSupplements from "../components/quote/preview/PreviewSupplements";
import PreviewPaymentConditions from "../components/quote/preview/PreviewPaymentConditions";
import PreviewTermsConditions from "../components/quote/preview/PreviewTermsConditions";

export default function QuotePreviewPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { hasRole } = useAuth();

  const [quote, setQuote] = useState(null);
  const [agency, setAgency] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [brandingFailed, setBrandingFailed] = useState(false);

  useEffect(() => {
    const loadQuote = quoteService.getById(id);
    const loadAgency = agencyService.getAgency().catch((err) => {
      // 403 is expected for roles without agency access: render unbranded without warning
      if (err.response?.status !== 403) setBrandingFailed(true);
      return null;
    });

    Promise.all([loadQuote, loadAgency])
      .then(([quoteData, agencyData]) => {
        setQuote(quoteData);
        setAgency(agencyData);
      })
      .catch((err) => setError(`Impossible de charger le devis : ${getErrorMessage(err)}`))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", mt: 8 }}>
        <CircularProgress aria-label="Chargement du devis" />
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ p: 3, maxWidth: 600, mx: "auto" }}>
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate("/dashboard")}>
          Retour au tableau de bord
        </Button>
      </Box>
    );
  }

  const previewTheme = agency?.primaryColor
    ? createTheme(baseTheme, {
        palette: {
          primary: { main: agency.primaryColor },
          ...(agency.secondaryColor && { secondary: { main: agency.secondaryColor } }),
        },
      })
    : baseTheme;

  return (
    <ThemeProvider theme={previewTheme}>
      <Box component="main" sx={{ bgcolor: "background.default", minHeight: "100vh", "@media print": { bgcolor: "transparent " } }}>
        <ThemeProvider theme={baseTheme}>
          <PreviewTopbar status={quote.status} showEdit={hasRole("EMPLOYEE")} onBack={() => navigate("/dashboard")} onEdit={() => navigate(`/quotes/${id}/edit`)} />
        </ThemeProvider>

        {brandingFailed && (
          <Alert severity="warning" sx={{ maxWidth: 1100, mx: "auto", mt: 2 }}>
            Impossible de charger la personnalisation de l'agence (logo, couleurs). Le devis s'affiche avec le style par défaut.
          </Alert>
        )}

        <PreviewCoverImage agency={agency} quote={quote} />

        <Box sx={{ bgcolor: "background.paper", maxWidth: 1100, mx: "auto", my: 4, px: { xs: 2, sm: 6 }, pt: 4, pb: 6, borderRadius: 2, "@media print": { boxShadow: "none", my: 0, borderRadius: 0, px: 3 } }}>
          <PreviewInfoGrid quote={quote} />
          <PreviewTravelWishes travelWishes={quote.travelWishes} />
          <PreviewItinerarySummary days={quote.days} />
          <PreviewDayProgram days={quote.days} />
          <PreviewAccommodations accommodations={quote.accommodations} />
          <PreviewInclusions inclusions={quote.inclusions} />
          <PreviewSupplements supplements={quote.supplements} currency={quote.currency} />
          <PreviewPaymentConditions paymentConditions={quote.paymentConditions} />
          <PreviewTermsConditions termsAndConditions={agency?.termsAndConditions} />
        </Box>
      </Box>
    </ThemeProvider>
  );
}
