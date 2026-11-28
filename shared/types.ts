export type CommuteMethod =
  | 'public_transit'
  | 'car_solo'
  | 'carpool'
  | 'walking'
  | 'cycling'
  | 'remote_work'
  | 'mixed';

export type OutdoorHabit =
  | 'minimal'
  | 'light_errands'
  | 'moderate_exercise'
  | 'heavy_outdoor_work'
  | 'school_dropoffs';

export type MainConcern =
  | 'winter_smog'
  | 'children_elderly'
  | 'respiratory_sensitivity'
  | 'indoor_air'
  | 'commute_exposure'
  | 'lowering_emissions';

export type IndoorResource =
  | 'hepa_purifier'
  | 'window_sealing'
  | 'exhaust_hood'
  | 'indoor_aqi_monitor'
  | 'n95_masks'
  | 'none_limited';

export type SustainabilityGoal =
  | 'cut_car_trips'
  | 'cleaner_heating_cooking'
  | 'energy_conservation'
  | 'community_carpool'
  | 'low_waste_habits';

export interface UserProfileInput {
  city: string;
  manualAqi?: number | null;
  commuteMethod: CommuteMethod;
  householdInfo?: string;
  outdoorHabits: OutdoorHabit;
  mainConcern: MainConcern;
  indoorResources: IndoorResource[];
  sustainabilityGoals: SustainabilityGoal[];
}

export type AqiBandKey =
  | 'good'
  | 'moderate'
  | 'sensitive'
  | 'unhealthy'
  | 'very_unhealthy'
  | 'hazardous'
  | 'unknown';

export interface AqiClassification {
  band: AqiBandKey;
  label: string;
  rangeLabel: string;
  shortGuidance: string;
  ventilationSafe: boolean;
  outdoorExerciseSafe: boolean;
}

export interface LiveAirQualityMeasurement {
  status: 'available';
  source: string;
  resolvedLocation: string;
  country?: string;
  latitude: number;
  longitude: number;
  observedAt: string;
  timezone: string;
  fetchedAt: string;
  usAqi: number | null;
  europeanAqi: number | null;
  pm25: number | null;
  pm10: number | null;
  nitrogenDioxide: number | null;
  ozone: number | null;
  units: {
    pm25: string;
    pm10: string;
    nitrogenDioxide: string;
    ozone: string;
  };
  regionalScaleNote: string;
}

export interface UnavailableAirQualityMeasurement {
  status: 'unavailable';
  source: string;
  queriedLocation: string;
  fetchedAt: string;
  reason: string;
  manualFallbackRecommended: true;
}

export type AirQualityLookupResult =
  | LiveAirQualityMeasurement
  | UnavailableAirQualityMeasurement;

export type RecommendationPriority = 'high' | 'medium' | 'low';

export interface RecommendationItem {
  id: string;
  title: string;
  action: string;
  reason: string;
  impact: string;
  priority: RecommendationPriority;
  practicality: string;
  category: string;
  limitations?: string;
}

export interface ImpactItem {
  id: string;
  title: string;
  why_it_matters: string;
  emission_mechanism: string;
  exposure_benefit: string;
  resource_savings: string;
  alternative_comparison: string;
}

export type SafetyUrgency = 'advisory' | 'caution' | 'medical_attention';

export interface SafetyNoteItem {
  id: string;
  title: string;
  audience: string;
  guidance: string;
  urgency: SafetyUrgency;
}

export interface GuidancePlan {
  summary: string;
  pollution_context: string;
  morning_actions: RecommendationItem[];
  midday_actions: RecommendationItem[];
  evening_actions: RecommendationItem[];
  indoor_air_quality: RecommendationItem[];
  sustainable_alternatives: RecommendationItem[];
  environmental_impact: ImpactItem[];
  safety_notes: SafetyNoteItem[];
  data_limitations: string[];
}

export interface GuidanceApiResponse {
  plan: GuidancePlan;
  airQuality: AirQualityLookupResult;
  effectiveAqi: {
    value: number | null;
    source: 'manual' | 'live_us_aqi' | 'none';
    scale: 'US EPA AQI (0-500)' | 'Unavailable';
    classification: AqiClassification;
  };
  generatedAt: string;
  cached: boolean;
}

export interface ValidationFieldErrors {
  city?: string;
  manualAqi?: string;
  commuteMethod?: string;
  householdInfo?: string;
  outdoorHabits?: string;
  mainConcern?: string;
  indoorResources?: string;
  sustainabilityGoals?: string;
}

export interface ApiErrorPayload {
  error: {
    code: string;
    message: string;
    fieldErrors?: ValidationFieldErrors;
    retryable: boolean;
  };
}

export type DashboardSection =
  | 'overview'
  | 'air-quality'
  | 'daily-plan'
  | 'indoor-air'
  | 'sustainability'
  | 'impact'
  | 'community'
  | 'safety'
  | 'preferences';

export interface UserPreferences {
  density: 'comfortable' | 'compact';
  reducedMotion: boolean;
  showRegionalScaleGuide: boolean;
}
