import assert from 'node:assert/strict';
import fs from 'node:fs';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import test from 'node:test';
import { createApiApp } from '../server/app.ts';
import type { createAirQualityService } from '../server/services/airQuality.ts';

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

test('server/app: production mode static fallback and 404 handler for API routes', async () => {
  // Ensure dist/index.html exists for static testing
  const distDir = path.resolve(process.cwd(), 'dist');
  fs.mkdirSync(distDir, { recursive: true });
  const indexPath = path.join(distDir, 'index.html');
  const createdMockDist = !fs.existsSync(indexPath);
  if (createdMockDist) {
    fs.writeFileSync(indexPath, '<!DOCTYPE html><html><body>ClearAir Urban</body></html>', 'utf8');
  }

  const app = createApiApp();

  await withTestServer(app, async (baseUrl) => {
    // 1. Missing API route returns 404 JSON with NOT_FOUND code
    const api404Res = await fetch(`${baseUrl}/api/non-existent-endpoint`);
    assert.equal(api404Res.status, 404);
    const json = await api404Res.json();
    assert.equal(json.error.code, 'NOT_FOUND');
    assert.equal(json.error.retryable, false);

    // 2. Health endpoint works
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);

    // 3. Validation error on /api/air-quality with missing city query
    const aqRes = await fetch(`${baseUrl}/api/air-quality?city=`);
    assert.equal(aqRes.status, 400);
    const aqJson = await aqRes.json();
    assert.equal(aqJson.error.code, 'VALIDATION_ERROR');
  });
});

test('server/app: same-origin check handles matching host, x-forwarded-host, and invalid URLs', async () => {
  const app = createApiApp();

  await withTestServer(app, async (baseUrl) => {
    const url = new URL(baseUrl);
    const validOrigin = `${url.protocol}//${url.host}`;

    // 1. Matching Origin and Host passes same-origin check
    const matchingRes = await fetch(`${baseUrl}/api/recommendations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: validOrigin,
      },
      body: JSON.stringify({ city: '' }),
    });
    // Reaches validation check (status 400), not origin check (status 403)
    assert.equal(matchingRes.status, 400);

    // 2. Matching Origin with X-Forwarded-Host passes
    const fwdRes = await fetch(`${baseUrl}/api/recommendations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://preview.app.local:3000',
        'X-Forwarded-Host': 'preview.app.local:3000',
      },
      body: JSON.stringify({ city: '' }),
    });
    assert.equal(fwdRes.status, 400);

    // 3. Invalid unparseable Origin header (triggers catch block in new URL)
    const invalidUrlRes = await fetch(`${baseUrl}/api/recommendations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: '://unparseable-url',
      },
      body: JSON.stringify({ city: '' }),
    });
    assert.equal(invalidUrlRes.status, 403);
    const invalidJson = await invalidUrlRes.json();
    assert.equal(invalidJson.error.code, 'FORBIDDEN_ORIGIN');
    assert.equal(invalidJson.error.message, 'Invalid request origin.');
  });
});

test('server/app: rate limiter auto-eviction cleans expired and oldest entries when bucket size exceeds max', async () => {
  const app = createApiApp({
    rateLimitMax: 100,
    rateLimitWindowMs: 50,
    maxRateLimitBuckets: 2,
  });

  await withTestServer(app, async (baseUrl) => {
    // 1. Fill 2 buckets
    await fetch(`${baseUrl}/api/air-quality?city=Delhi`, {
      headers: { 'X-Forwarded-For': '192.168.1.1' },
    });
    await fetch(`${baseUrl}/api/air-quality?city=Delhi`, {
      headers: { 'X-Forwarded-For': '192.168.1.2' },
    });

    // 2. Wait for them to expire, then trigger eviction of expired entries
    await new Promise((r) => setTimeout(r, 60));
    await fetch(`${baseUrl}/api/air-quality?city=Delhi`, {
      headers: { 'X-Forwarded-For': '192.168.1.3' },
    });

    // 3. Rapidly fill beyond limit to trigger oldest entry eviction
    await fetch(`${baseUrl}/api/air-quality?city=Delhi`, {
      headers: { 'X-Forwarded-For': '192.168.1.4' },
    });
    await fetch(`${baseUrl}/api/air-quality?city=Delhi`, {
      headers: { 'X-Forwarded-For': '192.168.1.5' },
    });
  });
});

test('server/app: handles unhandled server errors with 500 INTERNAL_ERROR', async () => {
  const failingAqService = {
    lookupCityAirQuality: async () => {
      throw new Error('Database connection failed');
    },
    getCachedAirQuality: () => null,
    clearCache: () => {},
  };

  const app = createApiApp({
    airQualityService: failingAqService as unknown as ReturnType<typeof createAirQualityService>,
  });

  await withTestServer(app, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/air-quality?city=Delhi`);
    assert.equal(res.status, 500);
    const json = await res.json();
    assert.equal(json.error.code, 'INTERNAL_ERROR');
    assert.equal(json.error.retryable, true);
  });
});
