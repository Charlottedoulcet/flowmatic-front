import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
import Alert from "@mui/material/Alert";
import Typography from "@mui/material/Typography";
import { ThemeProvider } from "@mui/material/styles";
import { publicQuoteService } from "../services/publicQuoteService";
import { buildPreviewTheme } from "../utils/previewTheme";
import QuoteDocument from "../components/quote/preview/QuoteDocument";

const GONE = "Ce lien est invalide ou a expiré.";

// The page URL is a bearer secret: no indexing, and no Referer to the (external) images it loads.
// react-helmet is not installed, so the tags are managed by hand.
function usePrivateHeadTags() {
  useEffect(() => {
    const tags = [["robots", "noindex"], ["referrer", "no-referrer"]].map(([name, content]) => {
      const meta = document.createElement("meta");
      meta.name = name;
      meta.content = content;
      document.head.appendChild(meta);
      return meta;
    });
    return () => tags.forEach((meta) => meta.remove());
  }, []);
}

function errorMessage(err) {
  const status = err?.response?.status;
  if (status === 404) return { text: GONE, title: true };
  if (status === 429) return { text: "Trop de requêtes. Patientez une minute puis réessayez." };
  return { text: "Impossible de charger le devis. Réessayez plus tard." };
}

// Keyed by token: a new link must never show the previous quote or error.
export default function PublicQuotePage() {
  const { token } = useParams();
  return <PublicQuoteView key={token} token={token} />;
}

function PublicQuoteView({ token }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  usePrivateHeadTags();

  useEffect(() => {
    let cancelled = false;
    publicQuoteService
      .getByToken(token)
      .then((result) => !cancelled && setData(result))
      .catch((err) => !cancelled && setError(errorMessage(err)));
    return () => {
      cancelled = true;
    };
  }, [token]);

  if (error) {
    return (
      <Box component="main" sx={{ p: 3, maxWidth: 600, mx: "auto", mt: 8, textAlign: "center" }}>
        {error.title ? (
          <Typography variant="h5" component="h1">{error.text}</Typography>
        ) : (
          <Alert severity="warning">{error.text}</Alert>
        )}
        {error.title && (
          <Typography color="text.secondary" sx={{ mt: 1 }}>
            Demandez un nouveau lien à votre agence de voyages.
          </Typography>
        )}
      </Box>
    );
  }

  if (!data) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", mt: 8 }}>
        <CircularProgress aria-label="Chargement du devis" />
      </Box>
    );
  }

  return (
    <ThemeProvider theme={buildPreviewTheme(data.agency)}>
      <Box component="main" sx={{ bgcolor: "background.default", minHeight: "100vh", "@media print": { bgcolor: "transparent" } }}>
        <QuoteDocument agency={data.agency} quote={data.quote} />
      </Box>
    </ThemeProvider>
  );
}
