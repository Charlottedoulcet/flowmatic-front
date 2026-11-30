// Lifecycle rules (the backend enforces them too): only PENDING and SENT are editable;
// PENDING, SENT and CANCELLED can be deleted; SIGNED and PAID are never deletable.
const EDITABLE = ["PENDING", "SENT"];
const DELETABLE = ["PENDING", "SENT", "CANCELLED"];
const ADJECTIVE = { SIGNED: "signé", PAID: "payé", CANCELLED: "annulé" };

export const canEditQuote = (status) => EDITABLE.includes(status);
export const canDeleteQuote = (status) => DELETABLE.includes(status);

export const editBlockedReason = (status) =>
  canEditQuote(status) ? null : `Un devis ${ADJECTIVE[status] ?? "verrouillé"} ne peut plus être modifié`;

export const deleteBlockedReason = (status) =>
  canDeleteQuote(status) ? null : `Un devis ${ADJECTIVE[status] ?? "verrouillé"} ne peut pas être supprimé`;
