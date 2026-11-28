import assert from 'node:assert/strict';
import fs from 'node:fs';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import test from 'node:test';
import { createApiApp } from '../server/app.ts';
import { createAirQualityService } from '../server/services/airQuality.ts';
import { createGeminiGuidanceService } from '../server/services/gemini.ts';

function validAiJsonPayload(): string {
  const rec = {
    title: 'Close windows during evening inversion',
    action: 'Keep exterior doors and windows shut and run HEPA filtration on medium.',
    reason: 'Evening cooling traps wood-smoke and vehicle PM2.5 near ground level.',
    impact: 'Limits infiltration of fine winter smog particles into living areas.',
    priority: 'high',
    practicality: 'Low effort',
    category: 'Indoor Air',
    limitations: 'Always run kitchen exhaust when cooking on gas.',
  };

  return JSON.stringify({
    summary: 'Tailored guidance for severe smog with indoor filtration and enclosed transit.',
    pollution_context: 'Elevated particulate pollution requires minimizing outdoor exertion.',
    morning_actions: [rec],
    midday_actions: [{ ...rec, title: 'Midday check before errands', priority: 'medium' }],
    evening_actions: [{ ...rec, title: 'Clean-air bedroom setup', priority: 'high' }],
    indoor_air_quality: [rec],
    sustainable_alternatives: [{ ...rec, title: 'Shared enclosed transit', category: 'Mobility' }],
    environmental_impact: [
      {
        title: 'Avoiding solo cold-start trips',
        why_it_matters: 'Reduces local street-level particulate emissions.',
        emission_mechanism: 'Eliminates inefficient cold-engine combustion cycles.',
        exposure_benefit: 'Avoids congested roadway pollution spikes.',
        resource_savings: 'Saves fuel across weekly errands.',
        alternative_comparison: 'Consolidating trips outperforms separate short drives.',
      },
    ],
    safety_notes: [
      {
        title: 'Respiratory symptom warning',
        audience: 'All household members',
        guidance: 'Seek prompt medical care for wheezing, chest tightness, or shortness of breath.',
        urgency: 'medical_attention',
      },
    ],
    data_limitations: ['General environmental guidance does not replace medical advice.'],
  });
}

async function withServer(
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

test('API: /api/health responds cleanly with security headers including CSP', async () => {
  const app = createApiApp();
  await withServer(app, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(res.headers.get('referrer-policy'), 'no-referrer');
    assert.equal(res.headers.get('x-powered-by'), null);
    const csp = res.headers.get('content-security-policy') ?? '';
    assert.ok(csp.includes("default-src 'self'"), 'Expected CSP default-src self');
    assert.ok(csp.includes("object-src 'none'"), 'Expected CSP object-src none');
    const body = await res.json();
    assert.deepEqual(body, { status: 'ok' });
  });
});

test('API: /api/air-quality returns real parsed provider data and gracefully handles unavailable/timeout', async () => {
  const okFetch = (async (url: string | URL) => {
    const str = String(url);
    if (str.includes('geocoding-api.open-meteo.com')) {
      return new Response(
        JSON.stringify({
          results: [{ name: 'Milan', admin1: 'Lombardy', country: 'Italy', latitude: 45.46, longitude: 9.19 }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    }
    return new Response(
      JSON.stringify({
        timezone: 'Europe/Rome',
        current_units: { pm2_5: 'μg/m³', pm10: 'μg/m³', nitrogen_dioxide: 'μg/m³', ozone: 'μg/m³' },
        current: { time: '2026-11-28T08:00', us_aqi: 142, european_aqi: 74, pm2_5: 52.4, pm10: 68.1, nitrogen_dioxide: 41.0, ozone: 18.2 },
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  }) as typeof fetch;

  const app = createApiApp({
    airQualityService: createAirQualityService({ fetchImpl: okFetch, disableCache: true }),
  });

  await withServer(app, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/air-quality?city=Milan`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.status, 'available');
    assert.equal(data.usAqi, 142);
    assert.equal(data.pm25, 52.4);
    assert.equal(data.observedAt, '2026-11-28T08:00');
  });

  // Failing upstream must NOT fabricate AQI readings
  const failingFetch = (async () => {
    throw new Error('ECONNREFUSED');
  }) as unknown as typeof fetch;

  const fallbackApp = createApiApp({
    airQualityService: createAirQualityService({ fetchImpl: failingFetch, disableCache: true }),
  });

  await withServer(fallbackApp, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/air-quality?city=Milan`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.status, 'unavailable');
    assert.equal(data.manualFallbackRecommended, true);
    assert.equal('usAqi' in data, false);
  });
});

test('API: /api/recommendations handles success, validation error, malformed AI JSON, timeout, and upstream errors without leaking secrets', async () => {
  const unavailableAq = createAirQualityService({
    fetchImpl: (async () => {
      throw new Error('offline');
    }) as unknown as typeof fetch,
    disableCache: true,
  });

  // 1. Successful AI response + manual AQI override
  const successApp = createApiApp({
    airQualityService: unavailableAq,
    geminiService: createGeminiGuidanceService({
      generateRawText: async () => validAiJsonPayload(),
      disableCache: true,
    }),
  });

  await withServer(successApp, async (baseUrl) => {
    // Rejects invalid input with 400
    const badRes = await fetch(`${baseUrl}/api/recommendations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        city: '   ',
        manualAqi: 999,
        commuteMethod: 'public_transit',
        outdoorHabits: 'light_errands',
        mainConcern: 'winter_smog',
      }),
    });
    assert.equal(badRes.status, 400);
    const badJson = await badRes.json();
    assert.equal(badJson.error.code, 'VALIDATION_ERROR');
    assert.ok(badJson.error.fieldErrors.city);
    assert.ok(badJson.error.fieldErrors.manualAqi);

    // Rejects unexpected JSON data types (array body, numeric city, non-array resources)
    const arrayRes = await fetch(`${baseUrl}/api/recommendations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(['not', 'an', 'object']),
    });
    assert.equal(arrayRes.status, 400);

    const wrongTypeRes = await fetch(`${baseUrl}/api/recommendations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        city: 12345,
        commuteMethod: 'public_transit',
        outdoorHabits: 'light_errands',
        mainConcern: 'winter_smog',
        indoorResources: 'hepa_purifier',
      }),
    });
    assert.equal(wrongTypeRes.status, 400);

    // Valid submission succeeds
    const okRes = await fetch(`${baseUrl}/api/recommendations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        city: 'New Delhi, India',
        manualAqi: 265,
        commuteMethod: 'public_transit',
        outdoorHabits: 'school_dropoffs',
        mainConcern: 'winter_smog',
        indoorResources: ['hepa_purifier'],
        sustainabilityGoals: ['cut_car_trips'],
      }),
    });
    assert.equal(okRes.status, 200);
    const okJson = await okRes.json();
    assert.equal(okJson.effectiveAqi.value, 265);
    assert.equal(okJson.effectiveAqi.source, 'manual');
    assert.equal(okJson.effectiveAqi.classification.band, 'very_unhealthy');
    assert.equal(okJson.plan.morning_actions.length, 1);
  });

  // 2. Malformed AI JSON returns 502 retryable error
  const malformedApp = createApiApp({
    airQualityService: unavailableAq,
    geminiService: createGeminiGuidanceService({
      generateRawText: async () => 'NOT_VALID_JSON{{{',
      disableCache: true,
    }),
  });
  await withServer(malformedApp, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/recommendations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        city: 'Lahore',
        commuteMethod: 'car_solo',
        outdoorHabits: 'minimal',
        mainConcern: 'winter_smog',
      }),
    });
    assert.equal(res.status, 502);
    const json = await res.json();
    assert.equal(json.error.code, 'AI_MALFORMED_RESPONSE');
    assert.equal(json.error.retryable, true);
  });

  // 3. Timeout returns 504 cleanly
  const timeoutApp = createApiApp({
    airQualityService: unavailableAq,
    geminiService: createGeminiGuidanceService({
      generateRawText: () => new Promise((resolve) => setTimeout(() => resolve(validAiJsonPayload()), 250)),
      timeoutMs: 30,
      disableCache: true,
    }),
  });
  await withServer(timeoutApp, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/recommendations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        city: 'Milan',
        commuteMethod: 'carpool',
        outdoorHabits: 'light_errands',
        mainConcern: 'indoor_air',
      }),
    });
    assert.equal(res.status, 504);
    const json = await res.json();
    assert.equal(json.error.code, 'AI_TIMEOUT');
  });

  // 4. Upstream error containing a secret key never leaks it to the client
  const leakTestApp = createApiApp({
    airQualityService: unavailableAq,
    geminiService: createGeminiGuidanceService({
      generateRawText: async () => {
        throw new Error('Upstream failure with secret AIzaSyFakeKey1234567890');
      },
      disableCache: true,
    }),
  });
  await withServer(leakTestApp, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/recommendations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        city: 'Salt Lake City',
        commuteMethod: 'remote_work',
        outdoorHabits: 'minimal',
        mainConcern: 'winter_smog',
      }),
    });
    assert.equal(res.status, 502);
    const rawBody = await res.text();
    assert.equal(rawBody.includes('AIzaSyFakeKey'), false);
  });
});

test('API: enforces rate limiting (429 + Retry-After), same-origin POST checks, malformed JSON (400), and payload cap (413)', async () => {
  const unavailableAq = createAirQualityService({
    fetchImpl: (async () => {
      throw new Error('offline');
    }) as unknown as typeof fetch,
    disableCache: true,
  });

  const guardedApp = createApiApp({
    airQualityService: unavailableAq,
    geminiService: createGeminiGuidanceService({
      generateRawText: async () => validAiJsonPayload(),
      disableCache: true,
    }),
    rateLimitMax: 2,
    rateLimitWindowMs: 60_000,
  });

  await withServer(guardedApp, async (baseUrl) => {
    // Cross-origin POST rejected with 403
    const corsRes = await fetch(`${baseUrl}/api/recommendations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://evil.example.com',
      },
      body: JSON.stringify({
        city: 'Milan',
        commuteMethod: 'car_solo',
        outdoorHabits: 'minimal',
        mainConcern: 'winter_smog',
      }),
    });
    assert.equal(corsRes.status, 403);
    const corsJson = await corsRes.json();
    assert.equal(corsJson.error.code, 'FORBIDDEN_ORIGIN');

    // Malformed JSON body rejected with 400
    const badJsonRes = await fetch(`${baseUrl}/api/recommendations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{invalid-json',
    });
    assert.equal(badJsonRes.status, 400);
    const badJsonBody = await badJsonRes.json();
    assert.equal(badJsonBody.error.code, 'INVALID_JSON');

    // Oversized body (>16kb) rejected with 413
    const hugeRes = await fetch(`${baseUrl}/api/recommendations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ city: 'Milan', padding: 'x'.repeat(20_000) }),
    });
    assert.equal(hugeRes.status, 413);
    const hugeBody = await hugeRes.json();
    assert.equal(hugeBody.error.code, 'PAYLOAD_TOO_LARGE');

    // Rate limit allows 2 requests then returns 429 + Retry-After
    const r1 = await fetch(`${baseUrl}/api/air-quality?city=Milan`);
    assert.equal(r1.status, 200);
    const r2 = await fetch(`${baseUrl}/api/air-quality?city=Milan`);
    assert.equal(r2.status, 200);
    const r3 = await fetch(`${baseUrl}/api/air-quality?city=Milan`);
    assert.equal(r3.status, 429);
    assert.ok(Number(r3.headers.get('retry-after')) >= 1);
    const r3Body = await r3.json();
    assert.equal(r3Body.error.code, 'RATE_LIMIT_EXCEEDED');
  });
});

test('API: caches identical Gemini requests (bypassed by forceRefresh) and recovers from transient failures via retry', async () => {
  const unavailableAq = createAirQualityService({
    fetchImpl: (async () => {
      throw new Error('offline');
    }) as unknown as typeof fetch,
    disableCache: true,
  });

  let callCount = 0;
  const cachedApp = createApiApp({
    airQualityService: unavailableAq,
    geminiService: createGeminiGuidanceService({
      generateRawText: async () => {
        callCount += 1;
        // Fail first attempt transiently to verify retry recovery
        if (callCount === 1) {
          throw new Error('503 temporary upstream glitch');
        }
        return validAiJsonPayload();
      },
      disableCache: false,
    }),
  });

  const payload = {
    city: 'New Delhi',
    manualAqi: 210,
    commuteMethod: 'public_transit',
    outdoorHabits: 'light_errands',
    mainConcern: 'winter_smog',
  };

  await withServer(cachedApp, async (baseUrl) => {
    // Request 1: fails once transiently then succeeds on retry (callCount -> 2)
    const first = await fetch(`${baseUrl}/api/recommendations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    assert.equal(first.status, 200);
    const firstJson = await first.json();
    assert.equal(firstJson.cached, false);
    assert.equal(callCount, 2);

    // Request 2 (identical): served from cache without calling model again
    const second = await fetch(`${baseUrl}/api/recommendations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    assert.equal(second.status, 200);
    const secondJson = await second.json();
    assert.equal(secondJson.cached, true);
    assert.equal(callCount, 2);

    // Request 3 (forceRefresh: true): bypasses cache and calls model again
    const third = await fetch(`${baseUrl}/api/recommendations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...payload, forceRefresh: true }),
    });
    assert.equal(third.status, 200);
    const thirdJson = await third.json();
    assert.equal(thirdJson.cached, false);
    assert.equal(callCount, 3);
  });
});

test('Security static check: frontend src/ never imports @google/genai, references GEMINI_API_KEY, or uses unsafe HTML sinks', () => {
  const srcRoot = path.resolve(process.cwd(), 'src');
  const forbiddenPatterns = [
    '@google/genai',
    'GEMINI_API_KEY',
    'dangerouslySetInnerHTML',
    'innerHTML',
    'document.write',
    'eval(',
  ];

  function collectFiles(dir: string): string[] {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    const files: string[] = [];
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        files.push(...collectFiles(fullPath));
      } else if (/\.(ts|tsx|js|jsx)$/.test(entry.name)) {
        files.push(fullPath);
      }
    }
    return files;
  }

  const files = collectFiles(srcRoot);
  assert.ok(files.length > 0, 'Expected frontend source files in src/');

  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    for (const pattern of forbiddenPatterns) {
      assert.equal(
        content.includes(pattern),
        false,
        `Forbidden security pattern "${pattern}" found in ${path.relative(process.cwd(), file)}`,
      );
    }
  }
});
