// Shape of GET /api/public/quotes/{token} (PublicQuoteResponse): no ids, no status, no client contact.
export const publicQuote = {
  agency: {
    name: "Agence Soleil",
    logoUrl: null,
    primaryColor: "#0a7d5a",
    secondaryColor: null,
    termsAndConditions: "Conditions générales de test",
  },
  quote: {
    title: "Safari au Kenya",
    clientName: "Marie Dupont",
    referenceNumber: "DEV-2026-001",
    participantCount: 2,
    destination: "Kenya",
    travelWishes: "Voir les lions",
    startDate: "2026-09-01",
    endDate: "2026-09-08",
    pricePerPerson: 2500,
    currency: "EUR",
    coverImageUrl: null,
    days: [],
    accommodations: [],
    inclusions: [],
    supplements: [],
    paymentConditions: [],
  },
  validUntil: "2026-12-31T00:00:00Z",
};
