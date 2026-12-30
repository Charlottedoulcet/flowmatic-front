// Lifecycle rules (the backend enforces them too): only PENDING and SENT are editable;
// a quote that is SIGNED/PAID, or that was ever signed (signedAt set), is never deletable.
const EDITABLE = ["PENDING", "SENT"];
const ADJECTIVE = { SIGNED: "signé", PAID: "payé", CANCELLED: "annulé" };

// Items without a number go last (the comparator's NaN between two of them keeps their order).
export const sortByNumber = (list, key) => [...(list ?? [])].sort((a, b) => (a[key] ?? Infinity) - (b[key] ?? Infinity));

export const canEditQuote = (status) => EDITABLE.includes(status);
export const canDeleteQuote = ({ status, signedAt } = {}) => !(status === "SIGNED" || status === "PAID" || signedAt);

export const editBlockedReason = (status) =>
  canEditQuote(status) ? null : `Un devis ${ADJECTIVE[status] ?? "verrouillé"} ne peut plus être modifié`;

export const deleteBlockedReason = (quote) =>
  canDeleteQuote(quote) ? null : `Un devis ${quote?.status === "PAID" ? "payé" : "signé"} ne peut pas être supprimé`;
