export type TransportModeId =
  | 'petrol_car'
  | 'hybrid_car'
  | 'electric_car'
  | 'urban_bus'
  | 'metro_rail'
  | 'walking_cycling'
  | 'remote_no_trip';

export interface TransportModeFactor {
  id: TransportModeId;
  label: string;
  /** Grams CO2e per vehicle-km (for cars) or per passenger-km (for transit/active). */
  gramsPerKm: number;
  usesOccupancy: boolean;
  outdoorExposureRisk: 'low' | 'moderate' | 'high';
  note: string;
}

/**
 * Reference emission factors derived from UK Government DESNZ / DEFRA 2024
 * Greenhouse Gas Reporting Conversion Factors (rounded representative averages
 * for urban passenger mobility comparison).
 */
export const EMISSION_FACTOR_SOURCE =
  'UK Government DESNZ / DEFRA 2024 Greenhouse Gas Reporting Conversion Factors (representative passenger transport averages)';

export const TRANSPORT_MODE_FACTORS: Readonly<Record<TransportModeId, TransportModeFactor>> = {
  petrol_car: {
    id: 'petrol_car',
    label: 'Petrol / Gasoline Car',
    gramsPerKm: 170,
    usesOccupancy: true,
    outdoorExposureRisk: 'low',
    note: 'Per vehicle-km (~170 g CO2e/km), divided across vehicle occupancy.',
  },
  hybrid_car: {
    id: 'hybrid_car',
    label: 'Hybrid Passenger Car',
    gramsPerKm: 120,
    usesOccupancy: true,
    outdoorExposureRisk: 'low',
    note: 'Per vehicle-km (~120 g CO2e/km), divided across vehicle occupancy.',
  },
  electric_car: {
    id: 'electric_car',
    label: 'Battery Electric Car (Grid Average)',
    gramsPerKm: 50,
    usesOccupancy: true,
    outdoorExposureRisk: 'low',
    note: 'Approximate grid-electricity average (~50 g CO2e/vehicle-km); varies strongly with local power mix.',
  },
  urban_bus: {
    id: 'urban_bus',
    label: 'Local Urban Bus',
    gramsPerKm: 102,
    usesOccupancy: false,
    outdoorExposureRisk: 'low',
    note: 'Per passenger-km (~102 g CO2e/p-km) assuming typical urban ridership.',
  },
  metro_rail: {
    id: 'metro_rail',
    label: 'Metro / Urban Rail / Tram',
    gramsPerKm: 35,
    usesOccupancy: false,
    outdoorExposureRisk: 'low',
    note: 'Per passenger-km (~35 g CO2e/p-km); enclosed transit reduces direct roadway particulate exposure.',
  },
  walking_cycling: {
    id: 'walking_cycling',
    label: 'Walking or Cycling',
    gramsPerKm: 0,
    usesOccupancy: false,
    outdoorExposureRisk: 'high',
    note: 'Zero direct tailpipe emissions; only recommended when outdoor AQI permits safe breathing.',
  },
  remote_no_trip: {
    id: 'remote_no_trip',
    label: 'Remote Work / Avoided Trip',
    gramsPerKm: 0,
    usesOccupancy: false,
    outdoorExposureRisk: 'low',
    note: 'Eliminates commute tailpipe emissions and roadway pollution exposure completely.',
  },
} as const;

export const TRANSPORT_MODE_LIST: readonly TransportModeFactor[] = Object.values(
  TRANSPORT_MODE_FACTORS,
);

export const CALCULATOR_LIMITS = {
  DISTANCE_MIN_KM: 0,
  DISTANCE_MAX_KM: 500,
  TRIPS_MIN: 0,
  TRIPS_MAX: 50,
  OCCUPANCY_MIN: 1,
  OCCUPANCY_MAX: 5,
} as const;

export interface ImpactCalculatorInput {
  currentMode: TransportModeId;
  alternativeMode: TransportModeId;
  distanceKm: number;
  tripsPerWeek: number;
  currentOccupancy: number;
  alternativeOccupancy: number;
}

export interface ImpactCalculatorValidation {
  valid: boolean;
  errors: {
    distanceKm?: string;
    tripsPerWeek?: string;
    currentOccupancy?: string;
    alternativeOccupancy?: string;
    modes?: string;
  };
}

export interface ImpactCalculationResult {
  weeklyDistanceKm: number;
  currentWeeklyKgCo2e: number;
  alternativeWeeklyKgCo2e: number;
  weeklyDifferenceKgCo2e: number;
  fourWeekDifferenceKgCo2e: number;
  /** Positive means reduction; null when baseline is 0 kg (avoids division by zero). */
  percentageReduction: number | null;
  direction: 'reduction' | 'increase' | 'no_change';
  formulaExplanation: string;
  exposureCaution: string | null;
  source: string;
  assumptions: readonly string[];
  limitations: readonly string[];
}

function roundToTwo(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function isTransportModeId(value: unknown): value is TransportModeId {
  return typeof value === 'string' && value in TRANSPORT_MODE_FACTORS;
}

export function validateCalculatorInput(
  input: ImpactCalculatorInput,
): ImpactCalculatorValidation {
  const errors: ImpactCalculatorValidation['errors'] = {};

  if (!isTransportModeId(input.currentMode) || !isTransportModeId(input.alternativeMode)) {
    errors.modes = 'Please choose valid transportation modes.';
  }

  if (
    !Number.isFinite(input.distanceKm) ||
    input.distanceKm < CALCULATOR_LIMITS.DISTANCE_MIN_KM ||
    input.distanceKm > CALCULATOR_LIMITS.DISTANCE_MAX_KM
  ) {
    errors.distanceKm = `One-way distance must be between ${CALCULATOR_LIMITS.DISTANCE_MIN_KM} and ${CALCULATOR_LIMITS.DISTANCE_MAX_KM} km.`;
  }

  if (
    !Number.isFinite(input.tripsPerWeek) ||
    !Number.isInteger(input.tripsPerWeek) ||
    input.tripsPerWeek < CALCULATOR_LIMITS.TRIPS_MIN ||
    input.tripsPerWeek > CALCULATOR_LIMITS.TRIPS_MAX
  ) {
    errors.tripsPerWeek = `Weekly trips must be a whole number between ${CALCULATOR_LIMITS.TRIPS_MIN} and ${CALCULATOR_LIMITS.TRIPS_MAX}.`;
  }

  if (
    !Number.isFinite(input.currentOccupancy) ||
    !Number.isInteger(input.currentOccupancy) ||
    input.currentOccupancy < CALCULATOR_LIMITS.OCCUPANCY_MIN ||
    input.currentOccupancy > CALCULATOR_LIMITS.OCCUPANCY_MAX
  ) {
    errors.currentOccupancy = `Occupancy must be a whole number between ${CALCULATOR_LIMITS.OCCUPANCY_MIN} and ${CALCULATOR_LIMITS.OCCUPANCY_MAX}.`;
  }

  if (
    !Number.isFinite(input.alternativeOccupancy) ||
    !Number.isInteger(input.alternativeOccupancy) ||
    input.alternativeOccupancy < CALCULATOR_LIMITS.OCCUPANCY_MIN ||
    input.alternativeOccupancy > CALCULATOR_LIMITS.OCCUPANCY_MAX
  ) {
    errors.alternativeOccupancy = `Occupancy must be a whole number between ${CALCULATOR_LIMITS.OCCUPANCY_MIN} and ${CALCULATOR_LIMITS.OCCUPANCY_MAX}.`;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function calculateTransportImpact(
  input: ImpactCalculatorInput,
  outdoorAirSafe = true,
): ImpactCalculationResult | null {
  const validation = validateCalculatorInput(input);
  if (!validation.valid) {
    return null;
  }

  const currentFactor = TRANSPORT_MODE_FACTORS[input.currentMode];
  const altFactor = TRANSPORT_MODE_FACTORS[input.alternativeMode];

  const weeklyDistanceKm = roundToTwo(input.distanceKm * input.tripsPerWeek);

  const currentPerKmGrams = currentFactor.usesOccupancy
    ? currentFactor.gramsPerKm / input.currentOccupancy
    : currentFactor.gramsPerKm;

  const altPerKmGrams = altFactor.usesOccupancy
    ? altFactor.gramsPerKm / input.alternativeOccupancy
    : altFactor.gramsPerKm;

  const currentWeeklyKg = roundToTwo((weeklyDistanceKm * currentPerKmGrams) / 1000);
  const altWeeklyKg = roundToTwo((weeklyDistanceKm * altPerKmGrams) / 1000);
  const weeklyDiffKg = roundToTwo(currentWeeklyKg - altWeeklyKg);
  const fourWeekDiffKg = roundToTwo(weeklyDiffKg * 4);

  let percentageReduction: number | null = null;
  if (currentWeeklyKg > 0) {
    percentageReduction = roundToTwo((weeklyDiffKg / currentWeeklyKg) * 100);
  }

  let direction: ImpactCalculationResult['direction'] = 'no_change';
  if (weeklyDiffKg > 0) direction = 'reduction';
  else if (weeklyDiffKg < 0) direction = 'increase';

  const currentRateText = currentFactor.usesOccupancy
    ? `${currentFactor.gramsPerKm} g/km ÷ ${input.currentOccupancy} occupant${input.currentOccupancy > 1 ? 's' : ''}`
    : `${currentFactor.gramsPerKm} g/passenger-km`;

  const altRateText = altFactor.usesOccupancy
    ? `${altFactor.gramsPerKm} g/km ÷ ${input.alternativeOccupancy} occupant${input.alternativeOccupancy > 1 ? 's' : ''}`
    : `${altFactor.gramsPerKm} g/passenger-km`;

  const formulaExplanation = `${weeklyDistanceKm} km/week × (${currentRateText}) = ${currentWeeklyKg} kg CO2e/week vs. ${weeklyDistanceKm} km/week × (${altRateText}) = ${altWeeklyKg} kg CO2e/week.`;

  const exposureCaution =
    !outdoorAirSafe && altFactor.outdoorExposureRisk === 'high'
      ? 'Health safety caution: Outdoor air quality is currently elevated or unverified. Avoid open-air walking or cycling during high smog—prefer enclosed metro/rail, carpooling, or remote work until outdoor AQI improves.'
      : null;

  return {
    weeklyDistanceKm,
    currentWeeklyKgCo2e: currentWeeklyKg,
    alternativeWeeklyKgCo2e: altWeeklyKg,
    weeklyDifferenceKgCo2e: weeklyDiffKg,
    fourWeekDifferenceKgCo2e: fourWeekDiffKg,
    percentageReduction,
    direction,
    formulaExplanation,
    exposureCaution,
    source: EMISSION_FACTOR_SOURCE,
    assumptions: [
      'Uses representative average passenger-transport CO2e factors (not vehicle-specific tailpipe tests).',
      'Four-week estimate assumes consistent weekly trip count (4 × weekly difference).',
      'Vehicle occupancy divides total car tailpipe emissions equally among occupants.',
    ],
    limitations: [
      'Estimated greenhouse gas (CO2e) reductions are not direct measurements of local PM2.5 concentration or personal lung exposure.',
      'Real-world emissions vary with vehicle age, winter cold-start idling, traffic congestion, bus occupancy, and regional electricity grid carbon intensity.',
      'Non-exhaust particulates (brake and tire wear) still occur for all road vehicles, including electric cars.',
    ],
  };
}
