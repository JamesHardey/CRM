export interface MeasurementField {
  id?: string;
  key: string;
  label: string;
  unit: string;
  gender?: string;
  section?: string;
  sortOrder?: number;
  source?: string;
}

const FEMALE_MEASUREMENT_FALLBACKS: MeasurementField[] = [
  { key: 'neck', label: 'Neck (round)', unit: "inch", gender: 'female', section: 'upper', source: 'fallback' },
  { key: 'shoulder', label: 'Shoulder (Shoulder to shoulder)', unit: "inch", gender: 'female', section: 'upper', source: 'fallback' },
  { key: 'bust', label: 'Bust (Armpit to armpit across the breasts)', unit: "inch", gender: 'female', section: 'upper', source: 'fallback' },
  { key: 'chest', label: 'Chest (Round the chest area to the back - 360 degrees)', unit: "inch", gender: 'female', section: 'upper', source: 'fallback' },
  { key: 'shoulderToUnderBust', label: 'Shoulder to Under Bust (Vertical measurement)', unit: "inch", gender: 'female', section: 'upper', source: 'fallback' },
  { key: 'longSleeve', label: 'Long Sleeve', unit: "inch", gender: 'female', section: 'upper', source: 'fallback' },
  { key: 'shortSleeve', label: 'Short Sleeve', unit: "inch", gender: 'female', section: 'upper', source: 'fallback' },
  { key: 'highWaist', label: 'High Waist (Abdomen to waist)', unit: "inch", gender: 'female', section: 'mid', source: 'fallback' },
  { key: 'waist', label: 'Waist (Above bottom)', unit: "inch", gender: 'female', section: 'mid', source: 'fallback' },
  { key: 'hips', label: 'Hips (Round the bottom)', unit: "inch", gender: 'female', section: 'mid', source: 'fallback' },
  { key: 'thigh', label: 'Thigh (of one leg)', unit: "inch", gender: 'female', section: 'lower', source: 'fallback' },
  { key: 'halfBodyToWaist', label: 'Half Body Length (Neckline to waistline)', unit: "inch", gender: 'female', section: 'mid', source: 'fallback' },
  { key: 'halfBodyToButtock', label: 'Half Body Length (Neckline to below buttock line)', unit: "inch", gender: 'female', section: 'mid', source: 'fallback' },
  { key: 'bodyToKnee', label: 'Body Length (Neckline to the back of the knee)', unit: "inch", gender: 'female', section: 'lower', source: 'fallback' },
  { key: 'fullBodyLength', label: 'Full Body Length (Neckline to the ankle)', unit: "inch", gender: 'female', section: 'lower', source: 'fallback' },
  { key: 'trouserLength', label: 'Trouser Length (to the ankle or knee for knickers)', unit: "inch", gender: 'female', section: 'lower', source: 'fallback' },
];

const MALE_MEASUREMENT_FALLBACKS: MeasurementField[] = [
  { key: 'head', label: 'Head', unit: "inch", gender: 'male', section: 'upper', source: 'fallback' },
  { key: 'neck', label: 'Neck (round)', unit: "inch", gender: 'male', section: 'upper', source: 'fallback' },
  { key: 'upperBodyToButtock', label: 'Upper Body Length (Neckline to below buttock line)', unit: "inch", gender: 'male', section: 'upper', source: 'fallback' },
  { key: 'upperBodyToKnee', label: 'Upper Body Length (Neckline to the knee)', unit: "inch", gender: 'male', section: 'upper', source: 'fallback' },
  { key: 'fullBodyLength', label: 'Full Body Length (Neckline to the ankle)', unit: "inch", gender: 'male', section: 'lower', source: 'fallback' },
  { key: 'shoulder', label: 'Shoulder (shoulder to shoulder)', unit: "inch", gender: 'male', section: 'upper', source: 'fallback' },
  { key: 'longSleeve', label: 'Long Sleeve (from the shoulder socket/Arm hole to the wrist)', unit: "inch", gender: 'male', section: 'upper', source: 'fallback' },
  { key: 'shortSleeve', label: 'Short Sleeve (from the shoulder socket/Arm hole to the elbow)', unit: "inch", gender: 'male', section: 'upper', source: 'fallback' },
  { key: 'cufflinkArea', label: 'Cufflink Area (same as wrist hole)', unit: "inch", gender: 'male', section: 'upper', source: 'fallback' },
  { key: 'chest', label: 'Chest (round the chest area to the back)', unit: "inch", gender: 'male', section: 'upper', source: 'fallback' },
  { key: 'roundBody', label: 'Round Body (Tummy)', unit: "inch", gender: 'male', section: 'mid', source: 'fallback' },
  { key: 'trouserLength', label: 'Trouser Length (to the ankle or knee for knickers)', unit: "inch", gender: 'male', section: 'lower', source: 'fallback' },
  { key: 'waist', label: 'Waist (Above bottom)', unit: "inch", gender: 'male', section: 'mid', source: 'fallback' },
  { key: 'hip', label: 'Hip (round the bottom)', unit: "inch", gender: 'male', section: 'mid', source: 'fallback' },
  { key: 'thigh', label: 'Thigh (of one leg)', unit: "inch", gender: 'male', section: 'lower', source: 'fallback' },
];

export const getMeasurementFieldFallbacks = (gender?: string) => {
  const normalizedGender = gender?.toLowerCase();

  if (normalizedGender === 'female') return FEMALE_MEASUREMENT_FALLBACKS;
  if (normalizedGender === 'male') return MALE_MEASUREMENT_FALLBACKS;

  return [...FEMALE_MEASUREMENT_FALLBACKS, ...MALE_MEASUREMENT_FALLBACKS];
};

export const mergeMeasurementFields = (
  backendFields: MeasurementField[] | undefined,
  fallbackFields: MeasurementField[],
) => {
  const merged = new Map<string, MeasurementField>();

  (backendFields || []).forEach((field) => {
    merged.set(field.key, field);
  });

  fallbackFields.forEach((field) => {
    if (!merged.has(field.key)) {
      merged.set(field.key, field);
    }
  });

  return Array.from(merged.values());
};

export const getMeasurementFieldsByGender = (
  fields: MeasurementField[] | undefined,
  gender?: string,
) => {
  const normalizedGender = gender?.toLowerCase();
  return (fields || []).filter((field) => {
    if (!normalizedGender) return true;
    return field.gender === 'all' || field.gender === normalizedGender;
  });
};

export const groupMeasurementFields = (
  fields: MeasurementField[] | undefined,
  values: Record<string, string>,
) => {
  const baseFields = fields || [];
  const knownKeys = new Set(baseFields.map((field) => field.key));
  const extraCustomFields = Object.keys(values || {})
    .filter((key) => !!values[key] && !knownKeys.has(key))
    .map((key) => ({
      key,
      label: key,
      unit: "inch",
      section: 'custom',
    }));

  return {
    upper: baseFields.filter((field) => field.section === 'upper'),
    mid: baseFields.filter((field) => field.section === 'mid'),
    lower: baseFields.filter((field) => field.section === 'lower'),
    custom: [
      ...baseFields.filter((field) => field.section === 'custom'),
      ...extraCustomFields,
    ],
  };
};
