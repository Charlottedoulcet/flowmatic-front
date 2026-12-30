import { useState, useRef, useEffect } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { quoteService } from "../services/quoteService";
import { useSnackbar } from "./useSnackbar";
import { useBeforeUnloadWarning } from "./useBeforeUnloadWarning";
import { getErrorMessage } from "../utils/getErrorMessage";
import { applyServerErrors } from "../utils/applyServerErrors";
import { sortByNumber } from "../utils/quoteRules";
import { formatDate } from "../utils/formatData";

// Form paths that display an inline error (server 400 field errors on these are shown under the field).
const INLINE_ERROR_FIELDS = ["title", "clientName", "destination", "participantCount", "startDate", "endDate", "pricePerPerson", "currency", "clientEmail", "accommodations.*.location", "paymentConditions.*.description", "days.*.date", "days.*.title", "supplements.*.pricePerPerson", "supplements.*.totalPrice", "paymentConditions.*.percentage"];

const DEFAULT_VALUES = {
  title: "",
  clientName: "",
  clientEmail: "",
  participantCount: 1,
  destination: "",
  travelWishes: "",
  startDate: "",
  endDate: "",
  pricePerPerson: "",
  currency: "EUR",
  coverImageUrl: "",
  days: [],
  inclusions: [],
  paymentConditions: [],
  supplements: [],
  accommodations: [],
};

// Date inputs only understand a real yyyy-MM-dd date; anything else would show as an empty field.
const isIsoDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v);
const DATE_LABELS = { startDate: "Date de début", endDate: "Date de fin" };

// Date text of the day at `index` for a trip starting on `start` (yyyy-MM-dd).
const dayDate = (start, index) => (start ? formatDate(new Date(Date.parse(start) + index * 86400000).toISOString()) : "");

// Values the user cannot edit are derived from what is on screen.
const toPayload = (data) => ({
  ...data,
  days: (data.days ?? []).map((d, i) => ({ ...d, dayNumber: i + 1 })),
  accommodations: (data.accommodations ?? []).map((a, i) => ({ ...a, displayOrder: i + 1 })),
  inclusions: (data.inclusions ?? []).map((inc) => ({ ...inc, included: Boolean(inc.included) })),
  // Supplements are always saved in the quote currency (single source: the Devise field).
  supplements: (data.supplements ?? []).map((s) => ({ ...s, currency: data.currency })),
});

export function useQuoteForm() {
  const [extracting, setExtracting] = useState(false);
  const extractingRef = useRef(false); // synchronous: a double click arrives before the re-render
  const [activeDay, setActiveDay] = useState(0);
  const [saving, setSaving] = useState(false);
  const { showSuccess, showError, SnackbarComponent } = useSnackbar();

  const { register, control, handleSubmit: rhfHandleSubmit, reset, watch, setValue, getValues, setError, clearErrors, formState: { errors, isDirty, dirtyFields } } =
    useForm({ defaultValues: DEFAULT_VALUES });

  useBeforeUnloadWarning(isDirty);

  // The day panels are hidden behind tabs: open the first one that has an error.
  function showDayWithError(dayIndexes) {
    const first = dayIndexes.map(Number).filter(Number.isInteger).sort((x, y) => x - y)[0];
    if (first !== undefined) setActiveDay(first);
  }

  const handleSubmit = (onValid) => (event) => {
    clearErrors(); // drop server errors of the previous attempt, they would block this one
    return rhfHandleSubmit(
      (data) => onValid(toPayload(data)),
      (invalid) => showDayWithError(Object.keys(invalid.days ?? {})),
    )(event);
  };

  const destination = watch("destination");
  const coverImageUrl = watch("coverImageUrl");

  const { fields: dayFields, append: appendDay, remove: removeDay } = useFieldArray({ control, name: "days" });
  const { fields: inclusionFields, append: appendInclusion, remove: removeInclusion } = useFieldArray({ control, name: "inclusions" });
  const { fields: paymentFields, append: appendPayment, remove: removePayment } = useFieldArray({ control, name: "paymentConditions" });
  const { fields: supplementFields, append: appendSupplement, remove: removeSupplement } = useFieldArray({ control, name: "supplements" });
  const { fields: accommodationFields, append: appendAccommodation, remove: removeAccommodation } = useFieldArray({ control, name: "accommodations" });

  // Quotes rarely give a date per day: derive them from the start date. A date from the PDF or typed by hand is kept.
  const startDate = watch("startDate");
  // A saved quote being opened is left as it is; changing its start date or its days is what triggers the fill.
  const tripEdited = Boolean(dirtyFields.startDate || dirtyFields.days);
  // Texts written here, per day row, so that only those are ever replaced. Row ids follow a removed day and are new after a reset.
  const generatedRef = useRef(new Map());
  useEffect(() => {
    if (!isIsoDate(startDate) || (!tripEdited && generatedRef.current.size === 0)) return;
    getValues("days").forEach((day, i) => {
      const id = dayFields[i]?.id;
      const date = dayDate(startDate, i);
      if (!id || day.date === date || (day.date && generatedRef.current.get(id) !== day.date)) return;
      generatedRef.current.set(id, date);
      setValue(`days.${i}.date`, date, { shouldDirty: true, shouldValidate: true });
    });
  }, [startDate, tripEdited, dayFields, getValues, setValue]);

  // Server 400 field errors go inline; anything else is toasted (French text only).
  function handleServerError(err) {
    // Only reached if the user refused to leave: the form is intact and a new token is picked up on the next save.
    if (err.response?.status === 401) {
      const message = "Session expirée : reconnectez-vous dans un autre onglet, puis enregistrez de nouveau.";
      showError(message);
      setError("root.server", { message });
      return;
    }
    const days = [];
    const setFieldError = (name, error) => {
      if (name.startsWith("days.")) days.push(name.split(".")[1]);
      setError(name, error);
    };
    const toast = applyServerErrors(err, setFieldError, INLINE_ERROR_FIELDS);
    showDayWithError(days);
    if (toast) {
      showError(toast);
      setError("root.server", { message: toast }); // stays on screen after the toast closes
    }
  }

  async function handlePdfExtract(file) {
    // Each extraction is paid: never start a file-less one or a second one.
    if (!file || extractingRef.current) return;
    extractingRef.current = true;
    setExtracting(true);
    try {
      const extracted = await quoteService.extract(file);
      // keepDefaultValues: extracted data must count as unsaved changes (isDirty) so useBlocker warns
      // The PDF never contains the client email or the cover image: keep what is already there.
      const values = {
        ...extracted,
        days: sortByNumber(extracted.days, "dayNumber"),
        // The form requires a name, and quotes often only give the category ("Hôtel 4 étoiles").
        accommodations: sortByNumber(extracted.accommodations, "displayOrder")?.map((a) => ({ ...a, name: a.name || ["Hôtel", a.rating].filter(Boolean).join(" ") })),
        clientEmail: getValues("clientEmail"),
        coverImageUrl: getValues("coverImageUrl"),
      };
      const badDates = Object.keys(DATE_LABELS).filter((name) => values[name] && !isIsoDate(values[name]));
      badDates.forEach((name) => (values[name] = ""));
      reset(values, { keepDefaultValues: true });
      setActiveDay(0);
      if (badDates.length) {
        showError(`${badDates.map((name) => DATE_LABELS[name]).join(" et ")} non reconnue dans le PDF : à saisir manuellement.`);
      } else {
        showSuccess("PDF extrait avec succès ! Vérifiez les données.");
      }
    } catch (err) {
      showError(getErrorMessage(err));
    } finally {
      extractingRef.current = false;
      setExtracting(false);
    }
  }

  return {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    errors,
    isDirty,
    destination,
    coverImageUrl,
    dayFields, appendDay, removeDay,
    inclusionFields, appendInclusion, removeInclusion,
    paymentFields, appendPayment, removePayment,
    supplementFields, appendSupplement, removeSupplement,
    accommodationFields, appendAccommodation, removeAccommodation,
    extracting,
    handlePdfExtract,
    activeDay,
    setActiveDay,
    saving,
    setSaving,
    handleServerError,
    showSuccess,
    showError,
    SnackbarComponent,
  };
}
