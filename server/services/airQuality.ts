import type { AirQualityLookupResult } from '../../shared/types.ts';
import { isRecord, validateCityQuery } from '../../shared/validation.ts';

const GEOCODING_ENDPOINT = 'https://geocoding-api.open-meteo.com/v1/search';
const AIR_QUALITY_ENDPOINT = 'https://air-quality-api.open-meteo.com/v1/air-quality';
const DEFAULT_TIMEOUT_MS = 4000;
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_CACHE_ENTRIES = 100;

interface CacheEntry {
  expiresAt: number;
  result: AirQualityLookupResult;
}

export interface AirQualityServiceOptions {
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  disableCache?: boolean;
}

const regionalScaleNote =
  'Displayed live readings include US EPA AQI (0–500) and European AQI (0–100+); national indices such as India NAQI or China AQI use different breakpoints and averaging periods.';

function readFiniteNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

async function fetchJsonWithTimeout(
  url: string,
  fetchImpl: typeof fetch,
  timeoutMs: number,
): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetchImpl(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`UPSTREAM_HTTP_${response.status}`);
    }

    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

export function createAirQualityService(options: AirQualityServiceOptions = {}) {
  const fetchImpl = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const cache = new Map<string, CacheEntry>();

  function setCache(key: string, result: AirQualityLookupResult): void {
    if (options.disableCache) return;
    if (cache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = cache.keys().next().value;
      if (oldestKey !== undefined) {
        cache.delete(oldestKey);
      }
    }
    cache.set(key, {
      expiresAt: Date.now() + CACHE_TTL_MS,
      result,
    });
  }

  async function lookupCityAirQuality(rawCity: string): Promise<AirQualityLookupResult> {
    const fetchedAt = new Date().toISOString();
    const cityCheck = validateCityQuery(rawCity);

    if (!cityCheck.valid) {
      return {
        status: 'unavailable',
        source: 'Open-Meteo Air Quality API',
        queriedLocation: typeof rawCity === 'string' ? rawCity.slice(0, 100) : '',
        fetchedAt,
        reason: cityCheck.error ?? 'Invalid location query.',
        manualFallbackRecommended: true,
      };
    }

    const normalizedKey = cityCheck.value.toLowerCase();
    if (!options.disableCache) {
      const cached = cache.get(normalizedKey);
      if (cached && cached.expiresAt > Date.now()) {
        return cached.result;
      }
    }

    try {
      // Step 1: Resolve city name to coordinates using allowlisted geocoding API
      const geoParams = new URLSearchParams({
        name: cityCheck.value,
        count: '1',
        language: 'en',
        format: 'json',
      });
      const geoUrl = `${GEOCODING_ENDPOINT}?${geoParams.toString()}`;
      const geoPayload = await fetchJsonWithTimeout(geoUrl, fetchImpl, timeoutMs);
      const results =
        isRecord(geoPayload) && Array.isArray(geoPayload.results)
          ? geoPayload.results
          : [];
      const topMatch = isRecord(results[0]) ? results[0] : null;

      const latitude = readFiniteNumber(topMatch?.latitude);
      const longitude = readFiniteNumber(topMatch?.longitude);
      const matchName = typeof topMatch?.name === 'string' ? topMatch.name : null;

      if (latitude === null || longitude === null || !matchName) {
        return {
          status: 'unavailable',
          source: 'Open-Meteo Air Quality API',
          queriedLocation: cityCheck.value,
          fetchedAt,
          reason:
            'No matching location was found in the live air-quality directory. Enter a manual AQI reading or try a nearby major city.',
          manualFallbackRecommended: true,
        };
      }

      const admin1 = typeof topMatch?.admin1 === 'string' ? topMatch.admin1 : '';
      const country = typeof topMatch?.country === 'string' ? topMatch.country : '';
      const resolvedLocation = [matchName, admin1, country].filter(Boolean).join(', ');

      // Step 2: Fetch current modelled air quality metrics using exact coordinates
      const aqParams = new URLSearchParams({
        latitude: String(latitude),
        longitude: String(longitude),
        current: 'us_aqi,european_aqi,pm2_5,pm10,nitrogen_dioxide,ozone',
        timezone: 'auto',
      });
      const aqUrl = `${AIR_QUALITY_ENDPOINT}?${aqParams.toString()}`;
      const aqPayload = await fetchJsonWithTimeout(aqUrl, fetchImpl, timeoutMs);

      const current =
        isRecord(aqPayload) && isRecord(aqPayload.current) ? aqPayload.current : null;
      const currentUnits =
        isRecord(aqPayload) && isRecord(aqPayload.current_units)
          ? aqPayload.current_units
          : {};

      const observedAt = typeof current?.time === 'string' ? current.time : null;
      const timezone =
        isRecord(aqPayload) && typeof aqPayload.timezone === 'string'
          ? aqPayload.timezone
          : 'UTC';
      const usAqi = readFiniteNumber(current?.us_aqi);
      const europeanAqi = readFiniteNumber(current?.european_aqi);
      const pm25 = readFiniteNumber(current?.pm2_5);
      const pm10 = readFiniteNumber(current?.pm10);
      const nitrogenDioxide = readFiniteNumber(current?.nitrogen_dioxide);
      const ozone = readFiniteNumber(current?.ozone);

      const hasAnyReading =
        usAqi !== null ||
        europeanAqi !== null ||
        pm25 !== null ||
        pm10 !== null;

      if (!observedAt || !hasAnyReading) {
        return {
          status: 'unavailable',
          source: 'Open-Meteo Air Quality API (CAMS / Global Model)',
          queriedLocation: cityCheck.value,
          fetchedAt,
          reason:
            'The live data provider responded without current pollutant readings for this location. You can enter a local AQI reading manually.',
          manualFallbackRecommended: true,
        };
      }

      const availableResult: AirQualityLookupResult = {
        status: 'available',
        source: 'Open-Meteo Air Quality API (CAMS / Global Model)',
        resolvedLocation,
        country: country || undefined,
        latitude,
        longitude,
        observedAt,
        timezone,
        fetchedAt,
        usAqi,
        europeanAqi,
        pm25,
        pm10,
        nitrogenDioxide,
        ozone,
        units: {
          pm25: typeof currentUnits.pm2_5 === 'string' ? currentUnits.pm2_5 : 'μg/m³',
          pm10: typeof currentUnits.pm10 === 'string' ? currentUnits.pm10 : 'μg/m³',
          nitrogenDioxide:
            typeof currentUnits.nitrogen_dioxide === 'string'
              ? currentUnits.nitrogen_dioxide
              : 'μg/m³',
          ozone: typeof currentUnits.ozone === 'string' ? currentUnits.ozone : 'μg/m³',
        },
        regionalScaleNote,
      };

      setCache(normalizedKey, availableResult);
      return availableResult;
    } catch (error) {
      const isAbort =
        error instanceof Error &&
        (error.name === 'AbortError' || error.message.includes('abort'));

      return {
        status: 'unavailable',
        source: 'Open-Meteo Air Quality API',
        queriedLocation: cityCheck.value,
        fetchedAt,
        reason: isAbort
          ? 'Live air-quality provider timed out. You can still enter a manual AQI reading or generate general winter smog guidance.'
          : 'Live air-quality data is temporarily unavailable. You can enter a manual AQI reading or proceed with general pollution-aware recommendations.',
        manualFallbackRecommended: true,
      };
    }
  }

  return { lookupCityAirQuality };
}
