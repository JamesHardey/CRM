export const INCH_TO_CM = 2.54;

export const inchToCm = (inch: string | number): string => {
  const val = typeof inch === 'string' ? parseFloat(inch) : inch;
  if (isNaN(val)) return '';
  return (val * INCH_TO_CM).toFixed(2);
};

export const cmToInch = (cm: string | number): string => {
  const val = typeof cm === 'string' ? parseFloat(cm) : cm;
  if (isNaN(val)) return '';
  return (val / INCH_TO_CM).toFixed(2);
};

export const formatMeasurement = (value: string | number | undefined, unit: 'inch' | 'cm' = 'inch'): string => {
  if (value === undefined || value === null || value === '') return 'N/A';
  return `${value} ${unit === 'inch' ? 'in' : 'cm'}`;
};
