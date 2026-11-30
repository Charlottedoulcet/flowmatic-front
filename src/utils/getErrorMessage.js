const FALLBACK = "Une erreur est survenue, réessayez";

export function getErrorMessage(err) {
  const res = err?.response;
  if (!res) return "Pas de connexion internet";
  if (res.status === 403) return "Accès refusé";
  if (res.status === 502) return "Service externe indisponible, réessayez";
  const msg = res.data?.message;
  return typeof msg === "string" && msg ? msg : FALLBACK;
}
