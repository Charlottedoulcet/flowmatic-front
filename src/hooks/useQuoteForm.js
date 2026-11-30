import { useState } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { quoteService } from "../services/quoteService";
import { useSnackbar } from "./useSnackbar";
import { getErrorMessage } from "../utils/getErrorMessage";
import { applyServerErrors } from "../utils/applyServerErrors";

// Form paths that display an inline error (server 400 field errors on these are shown under the field).
const INLINE_ERROR_FIELDS = ["title", "clientName", "destination", "participantCount", "startDate", "endDate", "pricePerPerson", "currency", "clientEmail", "accommodations.*.location", "paymentConditions.*.description", "days.*.date", "supplements.*.pricePerPerson", "supplements.*.totalPrice", "paymentConditions.*.percentage"];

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

export function useQuoteForm() {
  const [extracting, setExtracting] = useState(false);
  const [activeDay, setActiveDay] = useState(0);
  const [saving, setSaving] = useState(false);
  const { showSuccess, showError, SnackbarComponent } = useSnackbar();

  const { register, control, handleSubmit: rhfHandleSubmit, reset, watch, setValue, setError, formState: { errors, isDirty } } =
    useForm({ defaultValues: DEFAULT_VALUES });

  // Supplements are always saved in the quote currency (single source: the Devise field).
  const handleSubmit = (onValid) =>
    rhfHandleSubmit((data) =>
      onValid({ ...data, supplements: (data.supplements ?? []).map((s) => ({ ...s, currency: data.currency })) }),
    );

  const destination = watch("destination");
  const coverImageUrl = watch("coverImageUrl");

  const { fields: dayFields, append: appendDay, remove: removeDay } = useFieldArray({ control, name: "days" });
  const { fields: inclusionFields, append: appendInclusion, remove: removeInclusion } = useFieldArray({ control, name: "inclusions" });
  const { fields: paymentFields, append: appendPayment, remove: removePayment } = useFieldArray({ control, name: "paymentConditions" });
  const { fields: supplementFields, append: appendSupplement, remove: removeSupplement } = useFieldArray({ control, name: "supplements" });
  const { fields: accommodationFields, append: appendAccommodation, remove: removeAccommodation } = useFieldArray({ control, name: "accommodations" });

  // Server 400 field errors go inline; anything else is toasted (French text only).
  function handleServerError(err) {
    const toast = applyServerErrors(err, setError, INLINE_ERROR_FIELDS);
    if (toast) showError(toast);
  }

  async function handlePdfExtract(file) {
    setExtracting(true);
    try {
      const extracted = await quoteService.extract(file);
      // keepDefaultValues: extracted data must count as unsaved changes (isDirty) so useBlocker warns
      reset(extracted, { keepDefaultValues: true });
      setActiveDay(0);
      showSuccess("PDF extrait avec succès ! Vérifiez les données.");
    } catch (err) {
      showError(getErrorMessage(err));
    } finally {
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
