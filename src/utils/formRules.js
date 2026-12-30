// RHF rules shared across forms; they mirror the backend validation (French messages).
export const PASSWORD_RULES = {
  minLength: { value: 8, message: "Minimum 8 caractères" },
  maxLength: { value: 72, message: "Maximum 72 caractères" },
};

// Mirrors @NotBlank + @Size(max) of the backend DTOs.
export const maxText = (max) => ({ maxLength: { value: max, message: `Maximum ${max} caractères` } });
export const requiredText = (message, max) => ({
  validate: (v) => Boolean(v?.trim()) || message,
  ...maxText(max),
});
