import { getErrorMessage } from "./getErrorMessage";

// Server 400 messages look like "pricePerPerson: <msg>, accommodations[0].location: <msg>".
// A comma only starts a new entry when it is followed by "<path>: " (French messages contain commas).
const SPLIT = /,\s*(?=[A-Za-z_][\w.[\]]*: )/;
const ENTRY = /^([A-Za-z_][\w.[\]]*): (.*)$/s;

/**
 * Maps server field errors to RHF setError. `known` lists the form paths that show an inline error
 * ("accommodations.*.location" for array items). Returns the text to toast (French message parts only,
 * no technical paths) or null when everything was shown inline.
 */
export function applyServerErrors(err, setError, known) {
  const raw = err?.response?.data?.message;
  if (err?.response?.status !== 400 || typeof raw !== "string") return getErrorMessage(err);

  const entries = raw.split(SPLIT).map((part) => part.match(ENTRY));
  if (entries.some((e) => !e)) return getErrorMessage(err);

  const rest = [];
  for (const [, path, message] of entries) {
    const name = path.replace(/\[(\d+)\]/g, ".$1");
    if (known.includes(name.replace(/\.\d+(?=\.|$)/g, ".*"))) setError(name, { type: "server", message });
    else rest.push(message);
  }
  return rest.length ? rest.join(", ") : null;
}
