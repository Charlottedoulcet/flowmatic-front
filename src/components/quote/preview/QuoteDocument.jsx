import Box from "@mui/material/Box";
import PreviewCoverImage from "./PreviewCoverImage";
import PreviewInfoGrid from "./PreviewInfoGrid";
import PreviewTravelWishes from "./PreviewTravelWishes";
import PreviewItinerarySummary from "./PreviewItinerarySummary";
import PreviewDayProgram from "./PreviewDayProgram";
import PreviewAccommodations from "./PreviewAccommodations";
import PreviewInclusions from "./PreviewInclusions";
import PreviewSupplements from "./PreviewSupplements";
import PreviewPaymentConditions from "./PreviewPaymentConditions";
import PreviewTermsConditions from "./PreviewTermsConditions";

// The client-facing quote, shared by the staff preview and the public share page (read-only, no controls).
export default function QuoteDocument({ agency, quote }) {
  return (
    <>
      <PreviewCoverImage agency={agency} quote={quote} />
      {/* The agency's two brand colors, side by side under the cover */}
      <Box aria-hidden="true" sx={{ display: "flex", height: 8, printColorAdjust: "exact" }}>
        <Box sx={{ flex: 2, bgcolor: "primary.main" }} />
        <Box sx={{ flex: 1, bgcolor: "secondary.main" }} />
      </Box>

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
    </>
  );
}
