import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import SectionTitle from "./SectionTitle";

export default function PreviewAccommodations({ accommodations }) {
  if (!accommodations?.length) return null;

  return (
    <Box component="section" sx={{ mb: 4 }}>
      <SectionTitle>Vos hébergements</SectionTitle>
      {accommodations.map((acc, index) => (
        <Paper key={index} sx={{ mb: 1.5, overflow: "hidden" }}>
          <Box sx={{ p: { xs: 1.5, sm: 2.5 } }}>
            <Typography sx={{ fontWeight: 700, fontSize: "15px" }}>
              {acc.name}{" "}
              {(acc.rating || acc.location) && (
                <Typography component="span" sx={{ fontWeight: 400, color: "text.secondary", fontSize: "13px" }}>
                  {acc.rating}
                  {acc.location ? ` — ${acc.location}` : ""}
                </Typography>
              )}
            </Typography>
            {acc.description && (
              <Typography variant="body2" sx={{ color: "text.primary", mt: 0.5, lineHeight: 1.5 }}>
                {acc.description}
              </Typography>
            )}
          </Box>
        </Paper>
      ))}
    </Box>
  );
}
