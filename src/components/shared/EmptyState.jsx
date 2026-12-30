import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";

// action: { label, ...buttonProps } (onClick, or component + to for a router link)
export default function EmptyState({ icon: Icon, title, description, action, titleComponent = "h2", sx }) {
  const { label, ...buttonProps } = action ?? {};
  return (
    <Box role="status" sx={{ textAlign: "center", py: 6, px: 2, ...sx }}>
      {Icon && <Icon aria-hidden="true" sx={{ fontSize: 48, color: "text.disabled", mb: 1 }} />}
      <Typography variant="h2" component={titleComponent} color="text.secondary" gutterBottom>
        {title}
      </Typography>
      {description && (
        <Typography variant="body1" color="text.secondary" sx={{ mb: action ? 3 : 0 }}>
          {description}
        </Typography>
      )}
      {action && (
        <Button variant="contained" {...buttonProps}>
          {label}
        </Button>
      )}
    </Box>
  );
}
