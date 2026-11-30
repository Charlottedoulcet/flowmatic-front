export function formatDate(dateString) {
  if (!dateString) return "";
  return new Date(dateString).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

// "1 200 €" for EUR, "50 USD" for other currencies (code is unambiguous, unlike "$").
export function formatMoney(amount, currency) {
  const code = currency || "EUR";
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: code,
    currencyDisplay: code === "EUR" ? "symbol" : "code",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(Number(amount));
}
