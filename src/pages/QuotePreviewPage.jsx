import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { ThemeProvider } from "@mui/material/styles";
import baseTheme from "../styles/theme";
import { buildPreviewTheme } from "../utils/previewTheme";
import { useAuth } from "../context/useAuth";
import { agencyService } from "../services/agencyService";
import { quoteService } from "../services/quoteService";
import { getErrorMessage } from "../utils/getErrorMessage";

import PreviewTopbar from "../components/quote/preview/PreviewTopBar";
import ShareDialog from "../components/quote/share/ShareDialog";
import QuoteDocument from "../components/quote/preview/QuoteDocument";

export default function QuotePreviewPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { hasRole } = useAuth();

  const [quote, setQuote] = useState(null);
  const [agency, setAgency] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [shareOpen, setShareOpen] = useState(false);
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

  const previewTheme = buildPreviewTheme(agency);

  return (
    <ThemeProvider theme={previewTheme}>
      <Box component="main" sx={{ bgcolor: "background.default", minHeight: "100vh", "@media print": { bgcolor: "transparent " } }}>
        <ThemeProvider theme={baseTheme}>
          <PreviewTopbar status={quote.status} showEdit={hasRole("EMPLOYEE")} onShare={hasRole("EMPLOYEE") ? () => setShareOpen(true) : undefined} onBack={() => navigate("/dashboard")} onEdit={() => navigate(`/quotes/${id}/edit`)} />
        </ThemeProvider>

        {brandingFailed && (
          <Alert severity="warning" sx={{ maxWidth: 1100, mx: "auto", mt: 2 }}>
            Impossible de charger la personnalisation de l'agence (logo, couleurs). Le devis s'affiche avec le style par défaut.
          </Alert>
        )}

        <QuoteDocument agency={agency} quote={quote} />
        {hasRole("EMPLOYEE") && (
          <ThemeProvider theme={baseTheme}>
            <ShareDialog quoteId={quote.id} quoteStatus={quote.status} open={shareOpen} onClose={() => setShareOpen(false)} />
          </ThemeProvider>
        )}
      </Box>
    </ThemeProvider>
  );
}
