import Typography from "@mui/material/Typography";

export default function FormLabel({ children, htmlFor }) {
  return (
    <Typography variant="formLabel" component="label" htmlFor={htmlFor}>
      {children}
    </Typography>
  );
}
