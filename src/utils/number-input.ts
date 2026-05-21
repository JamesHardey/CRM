type NumericInputOptions = {
  allowDecimal?: boolean;
};

const DEFAULT_OPTIONS: Required<NumericInputOptions> = {
  allowDecimal: true,
};

export const stripGroupingSeparators = (value: string) => value.replace(/,/g, "");

export const normalizeNumericInput = (
  value: string,
  options?: NumericInputOptions,
) => {
  const { allowDecimal } = { ...DEFAULT_OPTIONS, ...options };
  const sanitized = stripGroupingSeparators(value).replace(
    allowDecimal ? /[^0-9.]/g : /[^0-9]/g,
    "",
  );

  if (!allowDecimal) {
    return sanitized;
  }

  const [integerPart = "", ...decimalParts] = sanitized.split(".");
  if (decimalParts.length === 0) {
    return integerPart;
  }

  return `${integerPart}.${decimalParts.join("")}`;
};

export const formatNumericInput = (
  value: string,
  options?: NumericInputOptions,
) => {
  const { allowDecimal } = { ...DEFAULT_OPTIONS, ...options };
  const normalized = normalizeNumericInput(value, { allowDecimal });

  if (!normalized) {
    return "";
  }

  const hasDecimalPoint = allowDecimal && normalized.includes(".");
  const [integerPart = "", decimalPart = ""] = normalized.split(".");
  const formattedInteger = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");

  if (!hasDecimalPoint) {
    return formattedInteger;
  }

  return `${formattedInteger}.${decimalPart}`;
};

export const parseNumericInput = (
  value: string,
  options?: NumericInputOptions,
) => {
  const normalized = normalizeNumericInput(value, options);

  if (!normalized) {
    return Number.NaN;
  }

  return Number(normalized);
};
