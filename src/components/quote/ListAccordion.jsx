import { useState } from "react";
import Accordion from "@mui/material/Accordion";

// Open when it already has rows; reopens whenever it holds an error, or the save would seem to do nothing.
export default function ListAccordion({ defaultExpanded, error, children }) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  // Adjusted during render (not in an effect): react.dev "You might not need an effect".
  const [seenError, setSeenError] = useState(error);
  if (error !== seenError) {
    setSeenError(error);
    if (error) setExpanded(true);
  }

  return (
    <Accordion expanded={expanded} onChange={(_, open) => setExpanded(open)}>
      {children}
    </Accordion>
  );
}
