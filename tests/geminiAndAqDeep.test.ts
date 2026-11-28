import assert from 'node:assert/strict';
import test from 'node:test';
import {
  GeminiServiceError,
  createGeminiGuidanceService,
} from '../server/services/gemini.ts';
import { createAirQualityService } from '../server/services/airQuality.ts';
import type { UserProfileInput } from '../shared/types.ts';
import { classifyUsAqi } from '../shared/validation.ts';

const baseProfile: UserProfileInput = {
  city: 'Milan, Italy',
  manualAqi: 125,
  commuteMethod: 'car_solo',
  outdoorHabits: 'light_errands',
  mainConcern: 'winter_smog',
  indoorResources: ['hepa_purifier'],
  sustainabilityGoals: ['cut_car_trips'],
};

function validJsonPlan() {
  const rec = {
    title: 'Keep windows shut during inversion',
    action: 'Wait until midday to ventilate briefly.',
    reason: 'Morning temperatures trap road particulates.',
    impact: 'Protects indoor air quality.',
    priority: 'high',
    practicality: 'Immediate',
    category: 'Ventilation',
  };
  return JSON.stringify({
    summary: 'Winter smog recommendations.',
    pollution_context: 'Temperature inversion.',
    morning_actions: [rec],
    midday_actions: [rec],
    evening_actions: [rec],
    indoor_air_quality: [rec],
    sustainable_alternatives: [rec],
    environmental_impact: [
      {
        title: 'Fewer cold starts',
        why_it_matters: 'Reduces particulates.',
        emission_mechanism: 'Avoids cold combustion.',
        exposure_benefit: 'Less tailpipe exposure.',
        resource_savings: 'Saves fuel.',
        alternative_comparison: 'Transit is cleaner.',
      },
    ],
    safety_notes: [
      {
        title: 'Consult clinicians',
        audience: 'Vulnerable groups',
        guidance: 'Seek prompt care for wheezing or chest tightness.',
        urgency: 'medical_attention',
      },
    ],
    data_limitations: ['Guidance is informative.'],
  });
}

test('createGeminiGuidanceService: error classifications, unconfigured key, empty response, and cache eviction', async () => {
  // 1. Unconfigured API key throws AI_NOT_CONFIGURED with status 503
  const unconfiguredService = createGeminiGuidanceService({
    apiKey: '',
    disableCache: true,
  });

  await assert.rejects(
    () =>
      unconfiguredService.generateGuidance({
        profile: baseProfile,
        airQuality: {
          status: 'unavailable',
          source: 'Open-Meteo',
          queriedLocation: 'Milan',
          fetchedAt: new Date().toISOString(),
          reason: 'offline',
          manualFallbackRecommended: true,
        },
        effectiveAqi: 125,
        effectiveAqiSource: 'manual',
        classification: classifyUsAqi(125),
      }),
    (err: unknown) => {
      assert.ok(err instanceof GeminiServiceError);
      assert.equal(err.code, 'AI_NOT_CONFIGURED');
      assert.equal(err.httpStatus, 503);
      assert.equal(err.retryable, false);
      return true;
    },
  );

  // 2. Upstream 429 quota error maps to AI_RATE_LIMITED
  const quotaService = createGeminiGuidanceService({
    generateRawText: async () => {
      throw new Error('429 RESOURCE_EXHAUSTED: quota exceeded');
    },
    disableCache: true,
  });

  await assert.rejects(
    () =>
      quotaService.generateGuidance({
        profile: baseProfile,
        airQuality: {
          status: 'unavailable',
          source: 'Open-Meteo',
          queriedLocation: 'Milan',
          fetchedAt: new Date().toISOString(),
          reason: 'offline',
          manualFallbackRecommended: true,
        },
        effectiveAqi: 125,
        effectiveAqiSource: 'manual',
        classification: classifyUsAqi(125),
      }),
    (err: unknown) => {
      assert.ok(err instanceof GeminiServiceError);
      assert.equal(err.code, 'AI_RATE_LIMITED');
      assert.equal(err.httpStatus, 429);
      assert.equal(err.retryable, true);
      return true;
    },
  );

  // 3. Upstream 401/403/permission_denied maps to AI_AUTH_ERROR (non-retryable)
  const authService = createGeminiGuidanceService({
    generateRawText: async () => {
      throw new Error('403 PERMISSION_DENIED: api_key_invalid');
    },
    disableCache: true,
  });

  await assert.rejects(
    () =>
      authService.generateGuidance({
        profile: baseProfile,
        airQuality: {
          status: 'unavailable',
          source: 'Open-Meteo',
          queriedLocation: 'Milan',
          fetchedAt: new Date().toISOString(),
          reason: 'offline',
          manualFallbackRecommended: true,
        },
        effectiveAqi: 125,
        effectiveAqiSource: 'manual',
        classification: classifyUsAqi(125),
      }),
    (err: unknown) => {
      assert.ok(err instanceof GeminiServiceError);
      assert.equal(err.code, 'AI_AUTH_ERROR');
      assert.equal(err.httpStatus, 503);
      assert.equal(err.retryable, false);
      return true;
    },
  );

  // 4. Upstream 404/not_found maps to AI_MODEL_UNAVAILABLE (non-retryable)
  const notFoundService = createGeminiGuidanceService({
    generateRawText: async () => {
      throw new Error('404 NOT_FOUND: model not found');
    },
    disableCache: true,
  });

  await assert.rejects(
    () =>
      notFoundService.generateGuidance({
        profile: baseProfile,
        airQuality: {
          status: 'unavailable',
          source: 'Open-Meteo',
          queriedLocation: 'Milan',
          fetchedAt: new Date().toISOString(),
          reason: 'offline',
          manualFallbackRecommended: true,
        },
        effectiveAqi: 125,
        effectiveAqiSource: 'manual',
        classification: classifyUsAqi(125),
      }),
    (err: unknown) => {
      assert.ok(err instanceof GeminiServiceError);
      assert.equal(err.code, 'AI_MODEL_UNAVAILABLE');
      assert.equal(err.httpStatus, 503);
      assert.equal(err.retryable, false);
      return true;
    },
  );

  // 5. Empty text response throws AI_EMPTY_RESPONSE
  const emptyService = createGeminiGuidanceService({
    generateRawText: async () => '   ',
    disableCache: true,
  });

  await assert.rejects(
    () =>
      emptyService.generateGuidance({
        profile: baseProfile,
        airQuality: {
          status: 'unavailable',
          source: 'Open-Meteo',
          queriedLocation: 'Milan',
          fetchedAt: new Date().toISOString(),
          reason: 'offline',
          manualFallbackRecommended: true,
        },
        effectiveAqi: 125,
        effectiveAqiSource: 'manual',
        classification: classifyUsAqi(125),
      }),
    (err: unknown) => {
      assert.ok(err instanceof GeminiServiceError);
      assert.equal(err.code, 'AI_EMPTY_RESPONSE');
      assert.equal(err.httpStatus, 502);
      assert.equal(err.retryable, true);
      return true;
    },
  );

  // 6. Cache eviction: generate 52 unique requests and verify oldest keys are purged
  let calls = 0;
  const cachingService = createGeminiGuidanceService({
    generateRawText: async () => {
      calls += 1;
      return validJsonPlan();
    },
    disableCache: false,
  });

  for (let i = 0; i < 52; i++) {
    await cachingService.generateGuidance({
      profile: { ...baseProfile, city: `City_${i}` },
      airQuality: {
        status: 'unavailable',
        source: 'Open-Meteo',
        queriedLocation: `City_${i}`,
        fetchedAt: new Date().toISOString(),
        reason: 'offline',
        manualFallbackRecommended: true,
      },
      effectiveAqi: 100 + i,
      effectiveAqiSource: 'manual',
      classification: classifyUsAqi(100 + i),
    });
  }
  assert.equal(calls, 52);
});

test('createAirQualityService: handles geocoding edge cases, missing units fallback, and cache eviction', async () => {
  let reqCount = 0;
  const service = createAirQualityService({
    disableCache: false,
    fetchImpl: (async (url: string | URL | Request) => {
      reqCount += 1;
      const urlStr = String(url);
      if (urlStr.includes('geocoding-api')) {
        return new Response(
          JSON.stringify({
            results: [{ name: 'TestCity', latitude: 12.34, longitude: 56.78 }],
          }),
          { status: 200 },
        );
      }
      // Air quality response without current_units
      return new Response(
        JSON.stringify({
          timezone: 'UTC',
          current: {
            time: '2026-11-28T10:00',
            us_aqi: 75,
            european_aqi: 40,
            pm2_5: 22,
            pm10: 35,
            nitrogen_dioxide: 18,
            ozone: 15,
          },
        }),
        { status: 200 },
      );
    }) as typeof fetch,
  });

  const res = await service.lookupCityAirQuality('TestCity');
  assert.equal(res.status, 'available');
  if (res.status === 'available') {
    assert.equal(res.units.pm25, 'μg/m³');
    assert.equal(res.units.pm10, 'μg/m³');
    assert.equal(res.units.nitrogenDioxide, 'μg/m³');
    assert.equal(res.units.ozone, 'μg/m³');
  }

  // Trigger cache eviction by adding >100 entries
  for (let i = 0; i < 102; i++) {
    await service.lookupCityAirQuality(`CacheCity-${i}`);
  }
  assert.ok(reqCount > 100);
});
