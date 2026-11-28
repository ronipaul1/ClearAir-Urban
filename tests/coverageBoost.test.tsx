import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { createApiApp } from '../server/app.ts';
import { createAirQualityService } from '../server/services/airQuality.ts';
import { createGeminiGuidanceService } from '../server/services/gemini.ts';
import { useAirQualityAssistant } from '../src/hooks/useAirQualityAssistant.ts';
import { DEFAULT_PROFILE } from '../src/constants/options.ts';
import { handleSidebarSelect } from '../src/components/SidebarNav.tsx';
import { AqiStatusPanel } from '../src/components/AqiStatusPanel.tsx';
import type { AddressInfo } from 'node:net';

async function withTestServer(
  app: ReturnType<typeof createApiApp>,
  run: (baseUrl: string) => Promise<void>,
) {
  const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const addr = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${addr.port}`;
  try {
    await run(baseUrl);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve())),
    );
  }
}

test('useAirQualityAssistant: executes live AQI lookup, plan submission, and error handling with mock fetch', async () => {
  const originalFetch = globalThis.fetch;
  let capturedHook = null as unknown as ReturnType<typeof useAirQualityAssistant>;

  function Harness() {
    capturedHook = useAirQualityAssistant('overview', {
      ...DEFAULT_PROFILE,
      city: 'New Delhi',
    });
    return <div>{capturedHook.profile.city}</div>;
  }

  try {
    // 1. Mock successful responses
    globalThis.fetch = (async (url: string | URL | Request) => {
      const urlStr = String(url);
      if (urlStr.includes('/api/air-quality')) {
        return new Response(
          JSON.stringify({
            status: 'available',
            source: 'Open-Meteo',
            resolvedLocation: 'New Delhi, India',
            latitude: 28.6,
            longitude: 77.2,
            observedAt: '2026-11-28T12:00',
            timezone: 'Asia/Kolkata',
            fetchedAt: '2026-11-28T12:05:00Z',
            usAqi: 240,
            europeanAqi: 110,
            pm25: 190,
            pm10: 240,
            nitrogenDioxide: 50,
            ozone: 20,
            units: { pm25: 'μg/m³', pm10: 'μg/m³', nitrogenDioxide: 'μg/m³', ozone: 'μg/m³' },
            regionalScaleNote: 'Note',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }

      // Mock recommendations response
      return new Response(
        JSON.stringify({
          plan: {
            summary: 'Summary',
            pollution_context: 'Context',
            morning_actions: [
              {
                id: 'm1',
                title: 'Action 1',
                action: 'Step',
                reason: 'Reason',
                impact: 'Impact',
                priority: 'high',
                practicality: 'Easy',
                category: 'Routine',
              },
            ],
            midday_actions: [],
            evening_actions: [],
            indoor_air_quality: [],
            sustainable_alternatives: [],
            environmental_impact: [],
            safety_notes: [],
            data_limitations: ['Limit'],
          },
          airQuality: {
            status: 'available',
            source: 'Open-Meteo',
            resolvedLocation: 'New Delhi',
            fetchedAt: '2026-11-28T12:00:00Z',
          },
          effectiveAqi: {
            value: 240,
            source: 'live_us_aqi',
            scale: 'US EPA AQI (0-500)',
            classification: {
              band: 'very_unhealthy',
              label: 'Very Unhealthy',
              rangeLabel: '201–300',
              shortGuidance: 'Guidance',
              ventilationSafe: false,
              outdoorExerciseSafe: false,
            },
          },
          generatedAt: '2026-11-28T12:00:00Z',
          cached: false,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    }) as typeof fetch;

    renderToStaticMarkup(<Harness />);
    assert.ok(capturedHook);
    const hook = capturedHook;

    // Trigger lookupAirQuality with valid city
    await hook.lookupAirQuality('New Delhi');

    // Trigger submitProfile (first run and forceRefresh)
    await hook.submitProfile(false);
    await hook.submitProfile(true);

    // 2. Mock 400 validation response with fieldErrors
    globalThis.fetch = (async () => {
      return new Response(
        JSON.stringify({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid city payload',
            fieldErrors: { city: 'Invalid city' },
            retryable: false,
          },
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } },
      );
    }) as typeof fetch;

    await hook.submitProfile(true);

    // 3. Mock network failure responses
    globalThis.fetch = (async () => {
      throw new Error('Network offline');
    }) as typeof fetch;

    await hook.lookupAirQuality('New Delhi');
    await hook.submitProfile(true);

    // 4. Test state operations
    hook.toggleActionComplete('m1');
    hook.clearPlanOnly();
    hook.resetPreferences();
    hook.resetAll();

    // 5. Test AbortError in lookupAirQuality and submitProfile
    globalThis.fetch = (async () => {
      const abortError = new DOMException('The operation was aborted.', 'AbortError');
      throw abortError;
    }) as typeof fetch;

    await hook.lookupAirQuality('New Delhi');
    await hook.submitProfile(true);

    // 6. Test concurrent submitProfile (second call returns false)
    let resolveInFlight: (() => void) | null = null;
    globalThis.fetch = (() => {
      return new Promise<Response>((resolve) => {
        resolveInFlight = () => {
          resolve(new Response(JSON.stringify({ plan: null }), { status: 500 }));
        };
      });
    }) as typeof fetch;

    const p1 = hook.submitProfile(false);
    const p2 = hook.submitProfile(false);
    const concurrentResult = await p2;
    assert.equal(concurrentResult, false);
    if (resolveInFlight) (resolveInFlight as () => void)();
    await p1;
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('SidebarNav: handleSidebarSelect notifies section change and closes mobile drawer', () => {
  let selected = '';
  let closed = false;
  handleSidebarSelect('safety', (s) => { selected = s; }, () => { closed = true; });
  assert.equal(selected, 'safety');
  assert.equal(closed, true);
});

test('AqiStatusPanel: compact mode, invalid timestamp, lookup error, and null pollutant units', () => {
  const panelHtml = renderToStaticMarkup(
    <AqiStatusPanel
      airQuality={{
        status: 'available',
        source: 'Open-Meteo',
        resolvedLocation: 'Rome, Italy',
        latitude: 41.9,
        longitude: 12.5,
        observedAt: 'invalid-date',
        timezone: 'Europe/Rome',
        fetchedAt: 'invalid-date',
        usAqi: 75,
        europeanAqi: 45,
        pm25: 22,
        pm10: 35,
        nitrogenDioxide: null,
        ozone: 30,
        units: { pm25: 'μg/m³', pm10: 'μg/m³', nitrogenDioxide: 'μg/m³', ozone: 'μg/m³' },
        regionalScaleNote: 'Note',
      }}
      manualAqi={null}
      isLookingUp={false}
      lookupError="Unable to reach sensor network"
      compact={true}
    />,
  );
  assert.ok(panelHtml.includes('Generally suitable briefly'));
  assert.ok(panelHtml.includes('Normal precautions'));
  assert.ok(panelHtml.includes('Unable to reach sensor network'));
  assert.ok(panelHtml.includes('N/A'));
});

test('server/app: handles effectiveAqi derived from live_us_aqi when manualAqi is null', async () => {
  const mockAqService = createAirQualityService({
    fetchImpl: (async (url: string | URL) => {
      const str = String(url);
      if (str.includes('geocoding-api')) {
        return new Response(
          JSON.stringify({
            results: [{ name: 'Paris', latitude: 48.85, longitude: 2.35, country: 'France' }],
          }),
          { status: 200 },
        );
      }
      return new Response(
        JSON.stringify({
          timezone: 'Europe/Paris',
          current: {
            time: '2026-11-28T10:00',
            us_aqi: 55,
            european_aqi: 30,
            pm2_5: 14,
            pm10: 22,
            nitrogen_dioxide: 25,
            ozone: 30,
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
    disableCache: true,
  });

  const mockGeminiService = createGeminiGuidanceService({
    generateRawText: async () => {
      const rec = {
        title: 'Light ventilation during afternoon',
        action: 'Open windows for 15 minutes.',
        reason: 'AQI is moderate.',
        impact: 'Air exchange.',
        priority: 'medium',
        practicality: 'Free',
        category: 'Ventilation',
      };
      return JSON.stringify({
        summary: 'Moderate air conditions.',
        pollution_context: 'Normal urban conditions.',
        morning_actions: [rec],
        midday_actions: [rec],
        evening_actions: [rec],
        indoor_air_quality: [rec],
        sustainable_alternatives: [rec],
        environmental_impact: [
          {
            title: 'Transit usage',
            why_it_matters: 'Cuts CO2e.',
            emission_mechanism: 'Less fuel burn.',
            exposure_benefit: 'Less road dust.',
            resource_savings: 'Saves fuel.',
            alternative_comparison: 'Bus vs car.',
          },
        ],
        safety_notes: [
          {
            title: 'Sensitive groups caution',
            audience: 'Sensitive individuals',
            guidance: 'Monitor breathing symptoms.',
            urgency: 'advisory',
          },
        ],
        data_limitations: ['Standard disclosures.'],
      });
    },
    disableCache: true,
  });

  const app = createApiApp({
    airQualityService: mockAqService,
    geminiService: mockGeminiService,
  });

  await withTestServer(app, async (baseUrl) => {
    // Submit profile without manualAqi so it uses live_us_aqi (55)
    const res = await fetch(`${baseUrl}/api/recommendations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        city: 'Paris',
        manualAqi: null,
        commuteMethod: 'public_transit',
        outdoorHabits: 'moderate_exercise',
        mainConcern: 'lowering_emissions',
      }),
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.effectiveAqi.source, 'live_us_aqi');
    assert.equal(body.effectiveAqi.value, 55);
    assert.equal(body.effectiveAqi.classification.band, 'moderate');
  });
});
