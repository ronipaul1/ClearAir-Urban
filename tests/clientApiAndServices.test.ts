import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ClientApiError,
  fetchLiveAirQuality,
  requestGuidancePlan,
} from '../src/services/api.ts';
import { createAirQualityService } from '../server/services/airQuality.ts';
import type { GuidanceApiResponse, UserProfileInput } from '../shared/types.ts';

const sampleProfile: UserProfileInput = {
  city: 'New Delhi, India',
  manualAqi: 240,
  commuteMethod: 'car_solo',
  householdInfo: 'Family of four with school-age children near main road',
  outdoorHabits: 'school_dropoffs',
  mainConcern: 'winter_smog',
  indoorResources: ['window_sealing', 'n95_masks'],
  sustainabilityGoals: ['cut_car_trips'],
};

const validGuidanceResponse: GuidanceApiResponse = {
  plan: {
    summary: 'Severe winter smog precautions for a Delhi family.',
    pollution_context: 'US EPA AQI 240 indicates very unhealthy winter smog.',
    morning_actions: [
      {
        id: 'm1',
        title: 'Shift school run indoors early',
        action: 'Use well-fitted masks and keep windows shut.',
        reason: 'Morning thermal inversion traps PM2.5.',
        impact: 'Reduces PM2.5 inhalation during peak rush hour.',
        priority: 'high',
        practicality: 'Immediate free adjustment.',
        category: 'Daily Routine',
      },
    ],
    midday_actions: [
      {
        id: 'md1',
        title: 'Keep windows closed during smog',
        action: 'Recirculate indoor air and run damp dusting.',
        reason: 'Outdoor AQI exceeds safe ventilation thresholds.',
        impact: 'Limits PM2.5 infiltration.',
        priority: 'high',
        practicality: 'No extra cost.',
        category: 'Indoor Protection',
      },
    ],
    evening_actions: [
      {
        id: 'e1',
        title: 'Run kitchen exhaust while cooking',
        action: 'Cover pots and avoid incense or indoor smoke.',
        reason: 'Indoor combustion adds to fine particulate load.',
        impact: 'Keeps indoor PM2.5 lower overnight.',
        priority: 'medium',
        practicality: 'Simple habit.',
        category: 'Indoor Air',
      },
    ],
    indoor_air_quality: [
      {
        id: 'ia1',
        title: 'Seal balcony door gaps',
        action: 'Use damp towel or weatherstripping along bottom sill.',
        reason: 'Blocks drafts carrying outdoor PM2.5.',
        impact: 'Reduces indoor smog intrusion.',
        priority: 'high',
        practicality: 'Low cost.',
        category: 'Indoor Air',
        limitations: 'Keep windows shut while AQI exceeds 150.',
      },
    ],
    sustainable_alternatives: [
      {
        id: 'sa1',
        title: 'Metro commute alternative',
        action: 'Replace solo car trips with metro rail where practical.',
        reason: 'Cuts per-passenger tailpipe NOx and CO2e.',
        impact: 'Lowers neighborhood rush-hour exhaust.',
        priority: 'medium',
        practicality: 'Feasible along Delhi Metro corridors.',
        category: 'Commute',
      },
    ],
    environmental_impact: [
      {
        id: 'ei1',
        title: 'Switching solo car trips to metro',
        why_it_matters: 'Traffic exhaust is a key urban PM2.5 precursor.',
        emission_mechanism: 'Reduces combustion NOx and tailpipe particulates.',
        exposure_benefit: 'Lowers street-level exposure near schools.',
        resource_savings: 'Saves fuel and parking energy.',
        alternative_comparison: 'Lower per-km emissions than solo petrol cars.',
      },
    ],
    safety_notes: [
      {
        id: 'sn1',
        title: 'Non-medical guidance boundary',
        audience: 'All households',
        guidance: 'This tool provides general environmental guidance, not medical advice.',
        urgency: 'advisory',
      },
    ],
    data_limitations: [
      'Model-derived AQI can differ from street-level monitors.',
    ],
  },
  airQuality: {
    status: 'unavailable',
    source: 'Open-Meteo Air Quality API',
    queriedLocation: 'New Delhi, India',
    fetchedAt: '2026-11-28T10:00:00.000Z',
    reason: 'Manual AQI used.',
    manualFallbackRecommended: true,
  },
  effectiveAqi: {
    value: 240,
    source: 'manual',
    scale: 'US EPA AQI (0-500)',
    classification: {
      band: 'very_unhealthy',
      label: 'Very Unhealthy',
      rangeLabel: '201–300',
      shortGuidance: 'Health alert: everyone may experience more serious health effects.',
      ventilationSafe: false,
      outdoorExerciseSafe: false,
    },
  },
  generatedAt: '2026-11-28T10:00:00.000Z',
  cached: false,
};

test('fetchLiveAirQuality handles success, API JSON errors, non-JSON errors, invalid payload, network errors, and AbortError', async () => {
  const originalFetch = globalThis.fetch;
  try {
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          status: 'available',
          source: 'Open-Meteo',
          resolvedLocation: 'Delhi, India',
          latitude: 28.61,
          longitude: 77.2,
          observedAt: '2026-11-28T12:00',
          timezone: 'Asia/Kolkata',
          fetchedAt: '2026-11-28T12:01:00Z',
          usAqi: 210,
          europeanAqi: 110,
          pm25: 160,
          pm10: 190,
          nitrogenDioxide: 40,
          ozone: 22,
          units: { pm25: 'μg/m³', pm10: 'μg/m³', nitrogenDioxide: 'μg/m³', ozone: 'μg/m³' },
          regionalScaleNote: 'US EPA AQI shown.',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      )) as typeof fetch;

    const okResult = await fetchLiveAirQuality('Delhi');
    assert.equal(okResult.status, 'available');

    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          error: {
            code: 'INVALID_CITY',
            message: 'City is invalid.',
            retryable: false,
            fieldErrors: { city: 'Too short' },
          },
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } },
      )) as typeof fetch;

    await assert.rejects(
      () => fetchLiveAirQuality('!'),
      (err: unknown) => {
        assert.ok(err instanceof ClientApiError);
        assert.equal(err.code, 'INVALID_CITY');
        assert.equal(err.status, 400);
        assert.equal(err.retryable, false);
        assert.equal(err.fieldErrors?.city, 'Too short');
        return true;
      },
    );

    globalThis.fetch = (async () =>
      new Response('Bad Gateway', { status: 503 })) as typeof fetch;

    await assert.rejects(
      () => fetchLiveAirQuality('Delhi'),
      (err: unknown) => {
        assert.ok(err instanceof ClientApiError);
        assert.equal(err.code, 'HTTP_ERROR');
        assert.equal(err.retryable, true);
        return true;
      },
    );

    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ unexpected: true }), { status: 200 })) as typeof fetch;

    await assert.rejects(
      () => fetchLiveAirQuality('Delhi'),
      (err: unknown) => err instanceof ClientApiError && err.code === 'INVALID_SERVER_PAYLOAD',
    );

    globalThis.fetch = (async () => {
      throw new TypeError('fetch failed');
    }) as typeof fetch;

    await assert.rejects(
      () => fetchLiveAirQuality('Delhi'),
      (err: unknown) => err instanceof ClientApiError && err.code === 'NETWORK_ERROR',
    );

    globalThis.fetch = (async () => {
      throw new DOMException('Aborted', 'AbortError');
    }) as typeof fetch;

    await assert.rejects(
      () => fetchLiveAirQuality('Delhi'),
      (err: unknown) => err instanceof DOMException && err.name === 'AbortError',
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('requestGuidancePlan handles success, structured error, invalid payload, network error, and AbortError', async () => {
  const originalFetch = globalThis.fetch;
  try {
    let receivedBody = '';
    globalThis.fetch = (async (_url, init) => {
      receivedBody = String(init?.body ?? '');
      return new Response(JSON.stringify(validGuidanceResponse), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }) as typeof fetch;

    const planRes = await requestGuidancePlan(sampleProfile, { forceRefresh: true });
    assert.equal(planRes.effectiveAqi.value, 240);
    assert.match(receivedBody, /"forceRefresh":true/);

    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ plan: null }), { status: 200 })) as typeof fetch;

    await assert.rejects(
      () => requestGuidancePlan(sampleProfile),
      (err: unknown) => err instanceof ClientApiError && err.code === 'INVALID_SERVER_PAYLOAD',
    );

    globalThis.fetch = (async () =>
      new Response('Too many requests', { status: 429 })) as typeof fetch;

    await assert.rejects(
      () => requestGuidancePlan(sampleProfile),
      (err: unknown) => err instanceof ClientApiError && err.status === 429 && err.retryable,
    );

    globalThis.fetch = (async () => {
      throw new Error('ECONNREFUSED');
    }) as typeof fetch;

    await assert.rejects(
      () => requestGuidancePlan(sampleProfile),
      (err: unknown) => err instanceof ClientApiError && err.code === 'NETWORK_ERROR',
    );

    globalThis.fetch = (async () => {
      throw new DOMException('Aborted', 'AbortError');
    }) as typeof fetch;

    await assert.rejects(
      () => requestGuidancePlan(sampleProfile),
      (err: unknown) => err instanceof DOMException && err.name === 'AbortError',
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('createAirQualityService caches valid lookups and gracefully handles invalid query, empty geocoding, missing readings, HTTP error, and timeout', async () => {
  let fetchCalls = 0;
  const service = createAirQualityService({
    fetchImpl: (async (url: string | URL | Request) => {
      fetchCalls += 1;
      const urlStr = String(url);
      if (urlStr.includes('geocoding-api')) {
        return new Response(
          JSON.stringify({
            results: [
              {
                name: 'New Delhi',
                admin1: 'Delhi',
                country: 'India',
                latitude: 28.6139,
                longitude: 77.209,
              },
            ],
          }),
          { status: 200 },
        );
      }
      return new Response(
        JSON.stringify({
          timezone: 'Asia/Kolkata',
          current: {
            time: '2026-11-28T12:00',
            us_aqi: 265,
            european_aqi: 132,
            pm2_5: 214.2,
            pm10: 250.1,
            nitrogen_dioxide: 48.2,
            ozone: 19.5,
          },
          current_units: {
            pm2_5: 'μg/m³',
            pm10: 'μg/m³',
            nitrogen_dioxide: 'μg/m³',
            ozone: 'μg/m³',
          },
        }),
        { status: 200 },
      );
    }) as typeof fetch,
  });

  const invalidRes = await service.lookupCityAirQuality('   ');
  assert.equal(invalidRes.status, 'unavailable');
  assert.equal(fetchCalls, 0);

  const first = await service.lookupCityAirQuality('New Delhi');
  assert.equal(first.status, 'available');
  assert.equal(fetchCalls, 2);

  const second = await service.lookupCityAirQuality('new delhi');
  assert.equal(second.status, 'available');
  assert.equal(fetchCalls, 2, 'Second lookup for same normalized city should hit TTL cache');

  const notFoundService = createAirQualityService({
    disableCache: true,
    fetchImpl: (async () =>
      new Response(JSON.stringify({ results: [] }), { status: 200 })) as typeof fetch,
  });
  const notFound = await notFoundService.lookupCityAirQuality('AtlantisCity999');
  assert.equal(notFound.status, 'unavailable');
  assert.equal(notFound.manualFallbackRecommended, true);

  const emptyReadingsService = createAirQualityService({
    disableCache: true,
    fetchImpl: (async (url: string | URL | Request) => {
      if (String(url).includes('geocoding-api')) {
        return new Response(
          JSON.stringify({
            results: [{ name: 'Testville', latitude: 10, longitude: 20 }],
          }),
          { status: 200 },
        );
      }
      return new Response(JSON.stringify({ current: {} }), { status: 200 });
    }) as typeof fetch,
  });
  const emptyReadings = await emptyReadingsService.lookupCityAirQuality('Testville');
  assert.equal(emptyReadings.status, 'unavailable');
  assert.match(emptyReadings.reason, /without current pollutant readings/i);

  const httpErrService = createAirQualityService({
    disableCache: true,
    fetchImpl: (async () => new Response('Server error', { status: 500 })) as typeof fetch,
  });
  const httpErr = await httpErrService.lookupCityAirQuality('Delhi');
  assert.equal(httpErr.status, 'unavailable');
  assert.match(httpErr.reason, /temporarily unavailable/i);

  const timeoutService = createAirQualityService({
    disableCache: true,
    fetchImpl: (async () => {
      const err = new Error('The operation was aborted');
      err.name = 'AbortError';
      throw err;
    }) as typeof fetch,
  });
  const timedOut = await timeoutService.lookupCityAirQuality('Delhi');
  assert.equal(timedOut.status, 'unavailable');
  assert.match(timedOut.reason, /timed out/i);
});
