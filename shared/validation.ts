import type {
  AqiClassification,
  CommuteMethod,
  GuidancePlan,
  ImpactItem,
  IndoorResource,
  MainConcern,
  OutdoorHabit,
  RecommendationItem,
  RecommendationPriority,
  SafetyNoteItem,
  SafetyUrgency,
  SustainabilityGoal,
  UserProfileInput,
  ValidationFieldErrors,
} from './types.ts';

export const INPUT_LIMITS = {
  CITY_MIN: 2,
  CITY_MAX: 100,
  HOUSEHOLD_MAX: 240,
  AQI_MIN: 0,
  AQI_MAX: 500,
  MAX_ARRAY_ITEMS: 8,
} as const;

export const ALLOWED_COMMUTE_METHODS: readonly CommuteMethod[] = [
  'public_transit',
  'car_solo',
  'carpool',
  'walking',
  'cycling',
  'remote_work',
  'mixed',
] as const;

export const ALLOWED_OUTDOOR_HABITS: readonly OutdoorHabit[] = [
  'minimal',
  'light_errands',
  'moderate_exercise',
  'heavy_outdoor_work',
  'school_dropoffs',
] as const;

export const ALLOWED_MAIN_CONCERNS: readonly MainConcern[] = [
  'winter_smog',
  'children_elderly',
  'respiratory_sensitivity',
  'indoor_air',
  'commute_exposure',
  'lowering_emissions',
] as const;

export const ALLOWED_INDOOR_RESOURCES: readonly IndoorResource[] = [
  'hepa_purifier',
  'window_sealing',
  'exhaust_hood',
  'indoor_aqi_monitor',
  'n95_masks',
  'none_limited',
] as const;

export const ALLOWED_SUSTAINABILITY_GOALS: readonly SustainabilityGoal[] = [
  'cut_car_trips',
  'cleaner_heating_cooking',
  'energy_conservation',
  'community_carpool',
  'low_waste_habits',
] as const;

const CONTROL_CHAR_REGEX = /[\u0000-\u001F\u007F]/g;
const HTML_TAG_REGEX = /<\/?[a-z][^>]*>/gi;
const STRAY_ANGLE_BRACKETS_REGEX = /[<>]/g;
const CITY_ALLOWED_CHARS = /^[\p{L}\p{N}\s,.'()-]+$/u;

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function sanitizePlainText(input: string, maxLength: number): string {
  return input
    .replace(CONTROL_CHAR_REGEX, ' ')
    .replace(HTML_TAG_REGEX, '')
    .replace(STRAY_ANGLE_BRACKETS_REGEX, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

export function validateCityQuery(raw: unknown): {
  valid: boolean;
  value: string;
  error?: string;
} {
  if (typeof raw !== 'string') {
    return { valid: false, value: '', error: 'Please enter a city or neighborhood name.' };
  }

  const trimmed = raw.replace(CONTROL_CHAR_REGEX, ' ').replace(/\s+/g, ' ').trim();
  if (trimmed.length === 0) {
    return { valid: false, value: '', error: 'City or location is required.' };
  }
  if (trimmed.length < INPUT_LIMITS.CITY_MIN) {
    return {
      valid: false,
      value: trimmed,
      error: `Location must be at least ${INPUT_LIMITS.CITY_MIN} characters.`,
    };
  }
  if (trimmed.length > INPUT_LIMITS.CITY_MAX) {
    return {
      valid: false,
      value: trimmed,
      error: `Location must be ${INPUT_LIMITS.CITY_MAX} characters or fewer.`,
    };
  }
  if (HTML_TAG_REGEX.test(trimmed) || !CITY_ALLOWED_CHARS.test(trimmed)) {
    return {
      valid: false,
      value: trimmed,
      error: 'Location can include letters, numbers, spaces, commas, periods, hyphens, and parentheses only.',
    };
  }

  return { valid: true, value: trimmed };
}

export function validateManualAqi(raw: unknown): {
  valid: boolean;
  value: number | null;
  error?: string;
} {
  if (raw === undefined || raw === null || raw === '') {
    return { valid: true, value: null };
  }

  let parsed: number;
  if (typeof raw === 'number') {
    parsed = raw;
  } else if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (trimmed === '') {
      return { valid: true, value: null };
    }
    if (!/^-?\d+(\.\d+)?$/.test(trimmed)) {
      return {
        valid: false,
        value: null,
        error: 'Manual AQI must be a whole number between 0 and 500.',
      };
    }
    parsed = Number(trimmed);
  } else {
    return {
      valid: false,
      value: null,
      error: 'Manual AQI must be a whole number between 0 and 500.',
    };
  }

  if (!Number.isFinite(parsed) || !Number.isInteger(parsed)) {
    return {
      valid: false,
      value: null,
      error: 'Manual AQI must be a whole integer between 0 and 500.',
    };
  }

  if (parsed < INPUT_LIMITS.AQI_MIN || parsed > INPUT_LIMITS.AQI_MAX) {
    return {
      valid: false,
      value: null,
      error: `Manual AQI must be between ${INPUT_LIMITS.AQI_MIN} and ${INPUT_LIMITS.AQI_MAX} (US EPA scale).`,
    };
  }

  return { valid: true, value: parsed };
}

export function validateProfileInput(raw: unknown): {
  valid: boolean;
  data?: UserProfileInput;
  errors: ValidationFieldErrors;
} {
  const errors: ValidationFieldErrors = {};

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      valid: false,
      errors: { city: 'Invalid request payload.' },
    };
  }

  const record = raw as Record<string, unknown>;

  const cityCheck = validateCityQuery(record.city);
  if (!cityCheck.valid) {
    errors.city = cityCheck.error;
  }

  const aqiCheck = validateManualAqi(record.manualAqi);
  if (!aqiCheck.valid) {
    errors.manualAqi = aqiCheck.error;
  }

  const commuteMethod = record.commuteMethod;
  if (
    typeof commuteMethod !== 'string' ||
    !ALLOWED_COMMUTE_METHODS.includes(commuteMethod as CommuteMethod)
  ) {
    errors.commuteMethod = 'Please choose a valid commute method.';
  }

  const outdoorHabits = record.outdoorHabits;
  if (
    typeof outdoorHabits !== 'string' ||
    !ALLOWED_OUTDOOR_HABITS.includes(outdoorHabits as OutdoorHabit)
  ) {
    errors.outdoorHabits = 'Please choose a valid outdoor activity habit.';
  }

  const mainConcern = record.mainConcern;
  if (
    typeof mainConcern !== 'string' ||
    !ALLOWED_MAIN_CONCERNS.includes(mainConcern as MainConcern)
  ) {
    errors.mainConcern = 'Please choose a primary concern.';
  }

  let cleanHousehold = '';
  if (record.householdInfo !== undefined && record.householdInfo !== null) {
    if (typeof record.householdInfo !== 'string') {
      errors.householdInfo = 'Household notes must be plain text.';
    } else if (record.householdInfo.trim().length > INPUT_LIMITS.HOUSEHOLD_MAX) {
      errors.householdInfo = `Household notes must be ${INPUT_LIMITS.HOUSEHOLD_MAX} characters or fewer.`;
    } else {
      cleanHousehold = sanitizePlainText(record.householdInfo, INPUT_LIMITS.HOUSEHOLD_MAX);
    }
  }

  const indoorResources: IndoorResource[] = [];
  if (record.indoorResources !== undefined && record.indoorResources !== null) {
    if (!Array.isArray(record.indoorResources)) {
      errors.indoorResources = 'Indoor resources must be a list.';
    } else if (record.indoorResources.length > INPUT_LIMITS.MAX_ARRAY_ITEMS) {
      errors.indoorResources = 'Too many indoor resources selected.';
    } else {
      for (const item of record.indoorResources) {
        if (
          typeof item !== 'string' ||
          !ALLOWED_INDOOR_RESOURCES.includes(item as IndoorResource)
        ) {
          errors.indoorResources = 'One or more indoor resources are invalid.';
          break;
        }
        if (!indoorResources.includes(item as IndoorResource)) {
          indoorResources.push(item as IndoorResource);
        }
      }
    }
  }

  const sustainabilityGoals: SustainabilityGoal[] = [];
  if (record.sustainabilityGoals !== undefined && record.sustainabilityGoals !== null) {
    if (!Array.isArray(record.sustainabilityGoals)) {
      errors.sustainabilityGoals = 'Sustainability goals must be a list.';
    } else if (record.sustainabilityGoals.length > INPUT_LIMITS.MAX_ARRAY_ITEMS) {
      errors.sustainabilityGoals = 'Too many sustainability goals selected.';
    } else {
      for (const item of record.sustainabilityGoals) {
        if (
          typeof item !== 'string' ||
          !ALLOWED_SUSTAINABILITY_GOALS.includes(item as SustainabilityGoal)
        ) {
          errors.sustainabilityGoals = 'One or more sustainability goals are invalid.';
          break;
        }
        if (!sustainabilityGoals.includes(item as SustainabilityGoal)) {
          sustainabilityGoals.push(item as SustainabilityGoal);
        }
      }
    }
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: {},
    data: {
      city: cityCheck.value,
      manualAqi: aqiCheck.value,
      commuteMethod: commuteMethod as CommuteMethod,
      householdInfo: cleanHousehold || undefined,
      outdoorHabits: outdoorHabits as OutdoorHabit,
      mainConcern: mainConcern as MainConcern,
      indoorResources,
      sustainabilityGoals,
    },
  };
}

export function classifyUsAqi(aqi: number | null | undefined): AqiClassification {
  if (aqi === null || aqi === undefined || !Number.isFinite(aqi) || aqi < 0) {
    return {
      band: 'unknown',
      label: 'AQI Unavailable',
      rangeLabel: 'No verified reading',
      shortGuidance:
        'Live AQI is unavailable and no manual reading was entered. Check local official monitors before ventilating or exercising outdoors.',
      ventilationSafe: false,
      outdoorExerciseSafe: false,
    };
  }

  if (aqi <= 50) {
    return {
      band: 'good',
      label: 'Good',
      rangeLabel: '0–50 US AQI',
      shortGuidance:
        'Air quality is satisfactory. Normal outdoor activity and brief cross-ventilation are generally appropriate.',
      ventilationSafe: true,
      outdoorExerciseSafe: true,
    };
  }

  if (aqi <= 100) {
    return {
      band: 'moderate',
      label: 'Moderate',
      rangeLabel: '51–100 US AQI',
      shortGuidance:
        'Acceptable for most people; unusually sensitive individuals should monitor symptoms during prolonged outdoor exertion.',
      ventilationSafe: true,
      outdoorExerciseSafe: true,
    };
  }

  if (aqi <= 150) {
    return {
      band: 'sensitive',
      label: 'Unhealthy for Sensitive Groups',
      rangeLabel: '101–150 US AQI',
      shortGuidance:
        'Children, older adults, and people with heart or lung conditions should reduce prolonged outdoor exertion and limit window opening during peak traffic or smog.',
      ventilationSafe: false,
      outdoorExerciseSafe: false,
    };
  }

  if (aqi <= 200) {
    return {
      band: 'unhealthy',
      label: 'Unhealthy',
      rangeLabel: '151–200 US AQI',
      shortGuidance:
        'Everyone may begin to experience health effects. Keep windows closed, prioritize indoor filtration, and shift strenuous exercise indoors.',
      ventilationSafe: false,
      outdoorExerciseSafe: false,
    };
  }

  if (aqi <= 300) {
    return {
      band: 'very_unhealthy',
      label: 'Very Unhealthy',
      rangeLabel: '201–300 US AQI',
      shortGuidance:
        'Health alert: elevated risk for everyone. Avoid outdoor exertion, seal drafts, run HEPA filtration continuously, and use well-fitting N95/KN95 masks if outdoor travel is unavoidable.',
      ventilationSafe: false,
      outdoorExerciseSafe: false,
    };
  }

  return {
    band: 'hazardous',
    label: 'Hazardous',
    rangeLabel: '301–500 US AQI',
    shortGuidance:
      'Emergency-level air pollution. Remain indoors in a clean-air room with windows tightly shut, avoid all outdoor exertion, and seek medical care promptly for breathing or chest symptoms.',
    ventilationSafe: false,
    outdoorExerciseSafe: false,
  };
}

const VALID_PRIORITIES: readonly RecommendationPriority[] = ['high', 'medium', 'low'];
const VALID_URGENCIES: readonly SafetyUrgency[] = ['advisory', 'caution', 'medical_attention'];

function readCleanString(value: unknown, maxLen: number): string | null {
  if (typeof value !== 'string') return null;
  const cleaned = sanitizePlainText(value, maxLen);
  return cleaned.length > 0 ? cleaned : null;
}

function validateRecommendationList(
  raw: unknown,
  prefix: string,
  minItems = 1,
): RecommendationItem[] | null {
  if (!Array.isArray(raw) || raw.length < minItems) {
    return null;
  }

  const items: RecommendationItem[] = [];
  for (let i = 0; i < Math.min(raw.length, 8); i++) {
    const entry = raw[i];
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
      return null;
    }
    const obj = entry as Record<string, unknown>;
    const title = readCleanString(obj.title, 120);
    const action = readCleanString(obj.action, 450);
    const reason = readCleanString(obj.reason, 450);
    const impact = readCleanString(obj.impact, 350);
    const practicality = readCleanString(obj.practicality, 120) ?? 'Practical daily step';
    const category = readCleanString(obj.category, 60) ?? 'Air Quality';
    const rawPriority = typeof obj.priority === 'string' ? obj.priority.toLowerCase().trim() : '';
    const priority: RecommendationPriority = VALID_PRIORITIES.includes(
      rawPriority as RecommendationPriority,
    )
      ? (rawPriority as RecommendationPriority)
      : 'medium';
    const limitations = readCleanString(obj.limitations, 300) ?? undefined;

    if (!title || !action || !reason || !impact) {
      return null;
    }

    items.push({
      id: `${prefix}-${i + 1}`,
      title,
      action,
      reason,
      impact,
      priority,
      practicality,
      category,
      limitations,
    });
  }

  return items.length >= minItems ? items : null;
}

function validateImpactList(raw: unknown): ImpactItem[] | null {
  if (!Array.isArray(raw) || raw.length < 1) {
    return null;
  }

  const items: ImpactItem[] = [];
  for (let i = 0; i < Math.min(raw.length, 6); i++) {
    const entry = raw[i];
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
      return null;
    }
    const obj = entry as Record<string, unknown>;
    const title = readCleanString(obj.title, 120);
    const why_it_matters = readCleanString(obj.why_it_matters, 400);
    const emission_mechanism = readCleanString(obj.emission_mechanism, 400);
    const exposure_benefit = readCleanString(obj.exposure_benefit, 400);
    const resource_savings = readCleanString(obj.resource_savings, 350);
    const alternative_comparison = readCleanString(obj.alternative_comparison, 400);

    if (
      !title ||
      !why_it_matters ||
      !emission_mechanism ||
      !exposure_benefit ||
      !resource_savings ||
      !alternative_comparison
    ) {
      return null;
    }

    items.push({
      id: `impact-${i + 1}`,
      title,
      why_it_matters,
      emission_mechanism,
      exposure_benefit,
      resource_savings,
      alternative_comparison,
    });
  }

  return items;
}

function validateSafetyList(raw: unknown): SafetyNoteItem[] | null {
  if (!Array.isArray(raw) || raw.length < 1) {
    return null;
  }

  const items: SafetyNoteItem[] = [];
  for (let i = 0; i < Math.min(raw.length, 8); i++) {
    const entry = raw[i];
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
      return null;
    }
    const obj = entry as Record<string, unknown>;
    const title = readCleanString(obj.title, 120);
    const audience = readCleanString(obj.audience, 100);
    const guidance = readCleanString(obj.guidance, 500);
    const rawUrgency = typeof obj.urgency === 'string' ? obj.urgency.toLowerCase().trim() : '';
    const urgency: SafetyUrgency = VALID_URGENCIES.includes(rawUrgency as SafetyUrgency)
      ? (rawUrgency as SafetyUrgency)
      : 'advisory';

    if (!title || !audience || !guidance) {
      return null;
    }

    items.push({
      id: `safety-${i + 1}`,
      title,
      audience,
      guidance,
      urgency,
    });
  }

  return items;
}

export function parseAndValidateGuidancePlan(rawText: string): {
  valid: boolean;
  plan?: GuidancePlan;
  error?: string;
} {
  if (typeof rawText !== 'string' || rawText.trim().length === 0) {
    return { valid: false, error: 'AI service returned an empty response.' };
  }

  let parsed: unknown;
  try {
    // Handle occasional markdown code fences gracefully if present
    const stripped = rawText
      .trim()
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
    parsed = JSON.parse(stripped);
  } catch {
    return { valid: false, error: 'AI service returned malformed JSON.' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { valid: false, error: 'AI response did not match the expected object structure.' };
  }

  const obj = parsed as Record<string, unknown>;
  const summary = readCleanString(obj.summary, 600);
  const pollution_context = readCleanString(obj.pollution_context, 700);
  const morning_actions = validateRecommendationList(obj.morning_actions, 'morning', 1);
  const midday_actions = validateRecommendationList(obj.midday_actions, 'midday', 1);
  const evening_actions = validateRecommendationList(obj.evening_actions, 'evening', 1);
  const indoor_air_quality = validateRecommendationList(obj.indoor_air_quality, 'indoor', 1);
  const sustainable_alternatives = validateRecommendationList(
    obj.sustainable_alternatives,
    'sustainable',
    1,
  );
  const environmental_impact = validateImpactList(obj.environmental_impact);
  const safety_notes = validateSafetyList(obj.safety_notes);

  const rawLimitations = Array.isArray(obj.data_limitations) ? obj.data_limitations : [];
  const data_limitations = rawLimitations
    .map((item) => readCleanString(item, 350))
    .filter((item): item is string => item !== null)
    .slice(0, 8);

  if (
    !summary ||
    !pollution_context ||
    !morning_actions ||
    !midday_actions ||
    !evening_actions ||
    !indoor_air_quality ||
    !sustainable_alternatives ||
    !environmental_impact ||
    !safety_notes
  ) {
    return {
      valid: false,
      error: 'AI response was missing one or more required guidance sections.',
    };
  }

  if (data_limitations.length === 0) {
    data_limitations.push(
      'Recommendations provide general environmental guidance and do not replace official local air-quality advisories or medical care.',
    );
  }

  return {
    valid: true,
    plan: {
      summary,
      pollution_context,
      morning_actions,
      midday_actions,
      evening_actions,
      indoor_air_quality,
      sustainable_alternatives,
      environmental_impact,
      safety_notes,
      data_limitations,
    },
  };
}
