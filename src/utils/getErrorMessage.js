const FALLBACK = "Une erreur est survenue, réessayez";

export function getErrorMessage(err) {
  const res = err?.response;
  if (!res) {
    if (err?.code === "ECONNABORTED") return "Le serveur met trop de temps à répondre";
    if (err?.code === "ERR_NETWORK" || err?.request) return "Pas de connexion internet";
    return FALLBACK; // JS exception, not a network problem
  }
  if (res.status === 403) return "Accès refusé";
  if (res.status === 502) return "Service externe indisponible, réessayez";
  if (res.status >= 500) return FALLBACK; // never show raw server errors
  const msg = res.data?.message;
  if (typeof msg === "string" && msg) return msg;
  return res.status === 404 ? "Élément introuvable" : FALLBACK;
}
