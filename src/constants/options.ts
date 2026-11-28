import type {
  AqiBandKey,
  CommuteMethod,
  DashboardSection,
  IndoorResource,
  MainConcern,
  OutdoorHabit,
  RecommendationPriority,
  SafetyUrgency,
  SustainabilityGoal,
  UserProfileInput,
} from '../../shared/types.ts';

export const DEFAULT_PROFILE: UserProfileInput = {
  city: '',
  manualAqi: null,
  commuteMethod: 'public_transit',
  householdInfo: '',
  outdoorHabits: 'light_errands',
  mainConcern: 'winter_smog',
  indoorResources: ['exhaust_hood'],
  sustainabilityGoals: ['cut_car_trips'],
};

export interface NavItemConfig {
  id: DashboardSection;
  label: string;
  shortTitle: string;
  description: string;
}

export const DASHBOARD_NAV_ITEMS: readonly NavItemConfig[] = [
  {
    id: 'overview',
    label: 'Overview',
    shortTitle: 'Dashboard Overview',
    description: 'Configure your location and household context to generate a tailored smog plan.',
  },
  {
    id: 'air-quality',
    label: 'Air Quality',
    shortTitle: 'Air-Quality Guidance',
    description: 'Live readings when available, pollutant breakdown, and regional AQI scale context.',
  },
  {
    id: 'daily-plan',
    label: 'Daily Plan',
    shortTitle: 'Daily Action Plan',
    description: 'Morning, midday, and evening low-emission routines tailored to pollution timing.',
  },
  {
    id: 'indoor-air',
    label: 'Indoor Air',
    shortTitle: 'Indoor Air Quality',
    description: 'Safe ventilation timing, source reduction, dust control, and filtration practices.',
  },
  {
    id: 'sustainability',
    label: 'Sustainability',
    shortTitle: 'Sustainable Alternatives',
    description: 'Lower-emission mobility and household choices that put health safety first.',
  },
  {
    id: 'impact',
    label: 'Impact',
    shortTitle: 'Environmental Impact',
    description: 'Interactive commute impact calculator and clear explanations of emission pathways.',
  },
  {
    id: 'community',
    label: 'Community',
    shortTitle: 'Community Awareness',
    description: 'Family smog readiness checklists, neighborhood actions, and shareable advisories.',
  },
  {
    id: 'safety',
    label: 'Safety',
    shortTitle: 'Safety Guidance',
    description: 'Protective steps for vulnerable groups, symptom awareness, and medical boundaries.',
  },
  {
    id: 'preferences',
    label: 'Preferences',
    shortTitle: 'User Preferences',
    description: 'Display density, motion comfort, and local workspace settings.',
  },
] as const;

export const COMMUTE_OPTIONS: readonly { value: CommuteMethod; label: string; hint: string }[] = [
  { value: 'public_transit', label: 'Public transit (bus, metro, rail)', hint: 'Shared rides with station walking segments' },
  { value: 'car_solo', label: 'Private car (solo)', hint: 'Cabin filtration and trip consolidation options' },
  { value: 'carpool', label: 'Carpool or shared ride', hint: 'Shared vehicle commuting' },
  { value: 'walking', label: 'Walking', hint: 'Direct outdoor exposure along street corridors' },
  { value: 'cycling', label: 'Cycling or e-bike', hint: 'Higher breathing rate outdoors' },
  { value: 'remote_work', label: 'Work or study from home', hint: 'Focus on indoor air and errand timing' },
  { value: 'mixed', label: 'Mixed commute', hint: 'Combination of transit, car, or walking' },
];

export const OUTDOOR_HABIT_OPTIONS: readonly { value: OutdoorHabit; label: string }[] = [
  { value: 'minimal', label: 'Mostly indoors (brief essential trips only)' },
  { value: 'light_errands', label: 'Light outdoor errands and short walks' },
  { value: 'school_dropoffs', label: 'Daily school runs, playground, or family walks' },
  { value: 'moderate_exercise', label: 'Regular outdoor jogging, sports, or walking' },
  { value: 'heavy_outdoor_work', label: 'Extended outdoor work or physical activity' },
];

export const MAIN_CONCERN_OPTIONS: readonly { value: MainConcern; label: string }[] = [
  { value: 'winter_smog', label: 'Navigating severe winter smog & temperature inversions' },
  { value: 'children_elderly', label: 'Protecting children, infants, or older family members' },
  { value: 'respiratory_sensitivity', label: 'Managing asthma or respiratory sensitivity' },
  { value: 'indoor_air', label: 'Keeping indoor home air cleaner during pollution spikes' },
  { value: 'commute_exposure', label: 'Lowering daily commute pollution exposure' },
  { value: 'lowering_emissions', label: 'Reducing household & travel emissions safely' },
];

export const INDOOR_RESOURCE_OPTIONS: readonly { value: IndoorResource; label: string }[] = [
  { value: 'hepa_purifier', label: 'HEPA air purifier' },
  { value: 'exhaust_hood', label: 'Kitchen range hood / bathroom exhaust' },
  { value: 'window_sealing', label: 'Weatherstripping or draft stoppers' },
  { value: 'indoor_aqi_monitor', label: 'Indoor PM2.5 / AQI monitor' },
  { value: 'n95_masks', label: 'Well-fitting N95 / KN95 / FFP2 masks' },
  { value: 'none_limited', label: 'Limited equipment (low-cost steps preferred)' },
];

export const SUSTAINABILITY_GOAL_OPTIONS: readonly { value: SustainabilityGoal; label: string }[] = [
  { value: 'cut_car_trips', label: 'Reduce unnecessary car trips' },
  { value: 'cleaner_heating_cooking', label: 'Cleaner indoor cooking & heating practices' },
  { value: 'energy_conservation', label: 'Lower winter home energy demand' },
  { value: 'community_carpool', label: 'Coordinate school or neighborhood carpools' },
  { value: 'low_waste_habits', label: 'Practical low-emission daily household habits' },
];

export const AQI_BAND_STYLES: Record<
  AqiBandKey,
  { textClass: string; surfaceClass: string; borderClass: string; severityText: string }
> = {
  good: {
    textClass: 'text-[#166534]',
    surfaceClass: 'bg-[#F0FDF4]',
    borderClass: 'border-[#BBF7D0]',
    severityText: 'Level 1 of 6 · Low Risk',
  },
  moderate: {
    textClass: 'text-[#854D0E]',
    surfaceClass: 'bg-[#FEFCE8]',
    borderClass: 'border-[#FEF08A]',
    severityText: 'Level 2 of 6 · Moderate',
  },
  sensitive: {
    textClass: 'text-[#9A3412]',
    surfaceClass: 'bg-[#FFF7ED]',
    borderClass: 'border-[#FED7AA]',
    severityText: 'Level 3 of 6 · Caution for Sensitive Groups',
  },
  unhealthy: {
    textClass: 'text-[#991B1B]',
    surfaceClass: 'bg-[#FEF2F2]',
    borderClass: 'border-[#FECACA]',
    severityText: 'Level 4 of 6 · Unhealthy for All',
  },
  very_unhealthy: {
    textClass: 'text-[#6B21A8]',
    surfaceClass: 'bg-[#FAF5FF]',
    borderClass: 'border-[#E9D5FF]',
    severityText: 'Level 5 of 6 · Health Alert',
  },
  hazardous: {
    textClass: 'text-[#881337]',
    surfaceClass: 'bg-[#FFF1F2]',
    borderClass: 'border-[#FECDD3]',
    severityText: 'Level 6 of 6 · Emergency Conditions',
  },
  unknown: {
    textClass: 'text-[#334E52]',
    surfaceClass: 'bg-[#F1F5F4]',
    borderClass: 'border-[#D5E1DF]',
    severityText: 'Unverified · Manual Check Advised',
  },
};

export const PRIORITY_LABELS: Record<
  RecommendationPriority,
  { label: string; textClass: string }
> = {
  high: { label: 'High priority', textClass: 'text-[#991B1B]' },
  medium: { label: 'Medium priority', textClass: 'text-[#9A3412]' },
  low: { label: 'Standard priority', textClass: 'text-[#0F766E]' },
};

export const SAFETY_URGENCY_LABELS: Record<
  SafetyUrgency,
  { label: string; textClass: string }
> = {
  medical_attention: { label: 'Seek medical care if present', textClass: 'text-[#991B1B]' },
  caution: { label: 'Protective caution', textClass: 'text-[#9A3412]' },
  advisory: { label: 'General safety guidance', textClass: 'text-[#0F766E]' },
};

export const REGIONAL_AQI_SCALES = [
  {
    system: 'US EPA AQI',
    scaleRange: '0–500 (6 categories)',
    primaryPollutants: 'PM2.5, PM10, O3, NO2, SO2, CO (NowCast / 24h)',
    notes: 'Used as the reference scale in ClearAir Urban manual entry and Open-Meteo US AQI.',
  },
  {
    system: 'European AQI (EAQI)',
    scaleRange: '0–100+ (6 bands: Good to Extremely Poor)',
    primaryPollutants: 'Hourly PM2.5, PM10, NO2, O3, SO2',
    notes: 'Numerically lower than US EPA AQI for identical PM2.5 concentrations.',
  },
  {
    system: 'India NAQI',
    scaleRange: '0–500 (Good to Severe)',
    primaryPollutants: '24h PM2.5, PM10, NO2, SO2, NH3, Pb; 8h CO, O3',
    notes: 'Commonly reported by CPCB during winter inversion episodes in northern Indian cities.',
  },
  {
    system: 'China AQI',
    scaleRange: '0–500 (Excellent to Severely Polluted)',
    primaryPollutants: '24h PM2.5, PM10, SO2, NO2; hourly/8h O3, CO',
    notes: 'Uses different lower-band breakpoints than US EPA for PM2.5.',
  },
] as const;

export const QUICK_EXAMPLE_CITIES = [
  'New Delhi, India',
  'Lahore, Pakistan',
  'Salt Lake City, USA',
  'Milan, Italy',
] as const;
