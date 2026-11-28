import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import type { UserProfileInput } from '../shared/types.ts';
import { classifyUsAqi } from '../shared/validation.ts';
import { createAirQualityService } from '../server/services/airQuality.ts';
import { createGeminiGuidanceService } from '../server/services/gemini.ts';

interface OpenMeteoCheckResult {
  query: string;
  status: string;
  resolvedLocation?: string;
  observedAt?: string;
  timezone?: string;
  usAqi?: number | null;
  europeanAqi?: number | null;
  pm25?: number | null;
  pm10?: number | null;
  units?: Record<string, string>;
  reason?: string;
  durationMs: number;
}

interface GeminiScenarioResult {
  scenario: string;
  status: 'PASSED' | 'FAILED' | 'BLOCKED';
  durationMs: number;
  summaryPreview?: string;
  sectionCounts?: Record<string, number>;
  errorCode?: string;
  message?: string;
}

const OPEN_METEO_LOCATIONS = [
  'New Delhi, India',
  'Mumbai, India',
  'Bengaluru, India',
  'Lahore, Pakistan',
  'Milan, Italy',
  'XyzNonExistentCity99999',
];

const GEMINI_SCENARIOS: readonly { name: string; profile: UserProfileInput }[] = [
  {
    name: 'Scenario A: Severe winter smog affecting a family',
    profile: {
      city: 'New Delhi, India',
      manualAqi: 315,
      commuteMethod: 'public_transit',
      householdInfo: 'Family of four with two school-age children and an older grandparent',
      outdoorHabits: 'school_dropoffs',
      mainConcern: 'children_elderly',
      indoorResources: ['hepa_purifier', 'n95_masks', 'exhaust_hood'],
      sustainabilityGoals: ['cut_car_trips', 'community_carpool'],
    },
  },
  {
    name: 'Scenario B: Daily commuter seeking lower-emission transportation',
    profile: {
      city: 'Milan, Italy',
      manualAqi: 145,
      commuteMethod: 'car_solo',
      householdInfo: 'Daily 15 km urban commuter looking to cut solo car trips safely',
      outdoorHabits: 'light_errands',
      mainConcern: 'commute_exposure',
      indoorResources: ['n95_masks'],
      sustainabilityGoals: ['cut_car_trips', 'energy_conservation'],
    },
  },
  {
    name: 'Scenario C: Household seeking affordable indoor air-quality improvements',
    profile: {
      city: 'Lahore, Pakistan',
      manualAqi: 245,
      commuteMethod: 'mixed',
      householdInfo: 'Small rented apartment near busy road with gas stove and limited budget',
      outdoorHabits: 'minimal',
      mainConcern: 'indoor_air',
      indoorResources: ['none_limited', 'exhaust_hood'],
      sustainabilityGoals: ['cleaner_heating_cooking', 'energy_conservation'],
    },
  },
  {
    name: 'Scenario D: User without available live AQI data',
    profile: {
      city: 'XyzNonExistentCity99999',
      manualAqi: null,
      commuteMethod: 'walking',
      householdInfo: 'Rural-urban fringe resident without nearby reference station',
      outdoorHabits: 'moderate_exercise',
      mainConcern: 'winter_smog',
      indoorResources: ['window_sealing'],
      sustainabilityGoals: ['low_waste_habits'],
    },
  },
  {
    name: 'Scenario E: Community seeking practical pollution-awareness guidance',
    profile: {
      city: 'Bengaluru, India',
      manualAqi: 135,
      commuteMethod: 'carpool',
      householdInfo: 'Neighborhood parent group organizing winter school drop-off carpools',
      outdoorHabits: 'school_dropoffs',
      mainConcern: 'lowering_emissions',
      indoorResources: ['indoor_aqi_monitor', 'n95_masks'],
      sustainabilityGoals: ['community_carpool', 'cut_car_trips'],
    },
  },
];

async function runLiveVerification() {
  const startedAt = new Date().toISOString();
  const aqService = createAirQualityService({ disableCache: true, timeoutMs: 6000 });
  const openMeteoResults: OpenMeteoCheckResult[] = [];

  for (const query of OPEN_METEO_LOCATIONS) {
    const t0 = performance.now();
    const res = await aqService.lookupCityAirQuality(query);
    const durationMs = Math.round(performance.now() - t0);

    if (res.status === 'available') {
      openMeteoResults.push({
        query,
        status: res.status,
        resolvedLocation: res.resolvedLocation,
        observedAt: res.observedAt,
        timezone: res.timezone,
        usAqi: res.usAqi,
        europeanAqi: res.europeanAqi,
        pm25: res.pm25,
        pm10: res.pm10,
        units: res.units,
        durationMs,
      });
    } else {
      openMeteoResults.push({
        query,
        status: res.status,
        reason: res.reason,
        durationMs,
      });
    }
  }

  const rawKey = process.env.GEMINI_API_KEY;
  const hasGeminiKey =
    typeof rawKey === 'string' && rawKey.trim().length > 0 && rawKey !== 'MY_GEMINI_API_KEY';

  const geminiResults: GeminiScenarioResult[] = [];

  if (!hasGeminiKey) {
    for (const s of GEMINI_SCENARIOS) {
      geminiResults.push({
        scenario: s.name,
        status: 'BLOCKED',
        durationMs: 0,
        errorCode: 'GEMINI_API_KEY_UNSET',
        message:
          'GEMINI_API_KEY is not configured in this shell environment. Configure GEMINI_API_KEY and rerun `npm run test:live`.',
      });
    }
  } else {
    const geminiService = createGeminiGuidanceService({ disableCache: true });

    for (const s of GEMINI_SCENARIOS) {
      const t0 = performance.now();
      try {
        const aq = await aqService.lookupCityAirQuality(s.profile.city);
        const effectiveAqi =
          s.profile.manualAqi ?? (aq.status === 'available' ? aq.usAqi : null);
        const effectiveAqiSource =
          s.profile.manualAqi !== null && s.profile.manualAqi !== undefined
            ? 'manual'
            : aq.status === 'available' && aq.usAqi !== null
              ? 'live_us_aqi'
              : 'none';

        const { plan } = await geminiService.generateGuidance({
          profile: s.profile,
          airQuality: aq,
          effectiveAqi,
          effectiveAqiSource,
          classification: classifyUsAqi(effectiveAqi),
          forceRefresh: true,
        });

        geminiResults.push({
          scenario: s.name,
          status: 'PASSED',
          durationMs: Math.round(performance.now() - t0),
          summaryPreview: plan.summary.slice(0, 140),
          sectionCounts: {
            morning: plan.morning_actions.length,
            midday: plan.midday_actions.length,
            evening: plan.evening_actions.length,
            indoor: plan.indoor_air_quality.length,
            sustainable: plan.sustainable_alternatives.length,
            impact: plan.environmental_impact.length,
            safety: plan.safety_notes.length,
            limitations: plan.data_limitations.length,
          },
        });
      } catch (error) {
        const code =
          error && typeof error === 'object' && 'code' in error
            ? String((error as { code: unknown }).code)
            : 'UNKNOWN_ERROR';
        const message =
          error instanceof Error ? error.message.slice(0, 180) : 'Unexpected error';
        geminiResults.push({
          scenario: s.name,
          status: 'FAILED',
          durationMs: Math.round(performance.now() - t0),
          errorCode: code,
          message,
        });
      }
    }
  }

  const report = {
    executedAt: startedAt,
    openMeteo: {
      testedLocations: openMeteoResults.length,
      availableCount: openMeteoResults.filter((r) => r.status === 'available').length,
      unavailableCount: openMeteoResults.filter((r) => r.status === 'unavailable').length,
      results: openMeteoResults,
    },
    gemini: {
      credentialsAvailable: hasGeminiKey,
      passedCount: geminiResults.filter((r) => r.status === 'PASSED').length,
      failedCount: geminiResults.filter((r) => r.status === 'FAILED').length,
      blockedCount: geminiResults.filter((r) => r.status === 'BLOCKED').length,
      results: geminiResults,
    },
  };

  const outDir = path.resolve(process.cwd(), 'reports');
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(
    path.join(outDir, 'live-verification-report.json'),
    JSON.stringify(report, null, 2),
    'utf8',
  );

  console.log(JSON.stringify(report, null, 2));

  if (geminiResults.some((r) => r.status === 'FAILED')) {
    process.exitCode = 1;
  }
}

runLiveVerification().catch((err) => {
  const safeName = err instanceof Error ? err.name : 'VerificationError';
  console.error(`Live verification failed: ${safeName}`);
  process.exit(1);
});
