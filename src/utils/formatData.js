export function formatDate(dateString) {
  if (!dateString) return "";
  // "2026-04-10" is parsed as UTC midnight: format in UTC, or it shows the day before west of Greenwich.
  return new Date(dateString).toLocaleDateString("fr-FR", {
    timeZone: "UTC",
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
