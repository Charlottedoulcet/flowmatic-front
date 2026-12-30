const SECTIONS = {
  days: "Jour",
  inclusions: "Inclusion",
  paymentConditions: "Condition de paiement",
  supplements: "Supplément",
  accommodations: "Hébergement",
};

const FIELDS = {
  title: "titre",
  clientName: "nom du client",
  clientEmail: "e-mail du client",
  participantCount: "nombre de participants",
  destination: "destination",
  startDate: "date de début",
  endDate: "date de fin",
  pricePerPerson: "prix par personne",
  currency: "devise",
  date: "date",
  name: "nom",
  location: "lieu",
  rating: "catégorie",
  description: "description",
  percentage: "pourcentage",
  dueDateDescription: "échéance",
  totalPrice: "prix total",
};

/**
 * Turns react-hook-form errors into locations such as "Jour 2 : date". The message itself stays next to the
 * field; only server errors without a field (root.server) are repeated here.
 */
export function listFormErrors(errors, path = []) {
  return Object.entries(errors ?? {}).flatMap(([key, node]) => {
    if (!node) return [];
    if (path[0] === "root") return [node.message];
    if (typeof node.message !== "string") return listFormErrors(node, [...path, key]);
    const [section, index] = path;
    return [`${SECTIONS[section] ? `${SECTIONS[section]} ${Number(index) + 1}` : "Devis"} : ${FIELDS[key] ?? key}`];
  });
}
