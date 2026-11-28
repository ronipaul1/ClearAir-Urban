import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import type {
  AirQualityLookupResult,
  ApiErrorPayload,
  GuidanceApiResponse,
} from '../shared/types.ts';
import {
  classifyUsAqi,
  isRecord,
  validateCityQuery,
  validateProfileInput,
} from '../shared/validation.ts';
import { createAirQualityService } from './services/airQuality.ts';
import {
  createGeminiGuidanceService,
  GeminiServiceError,
} from './services/gemini.ts';

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

export interface ServerAppDependencies {
  airQualityService?: ReturnType<typeof createAirQualityService>;
  geminiService?: ReturnType<typeof createGeminiGuidanceService>;
  rateLimitMax?: number;
  rateLimitWindowMs?: number;
  maxRateLimitBuckets?: number;
}

function sendApiError(
  res: Response,
  status: number,
  code: string,
  message: string,
  retryable: boolean,
  fieldErrors?: ApiErrorPayload['error']['fieldErrors'],
): void {
  const payload: ApiErrorPayload = {
    error: {
      code,
      message,
      ...(fieldErrors && Object.keys(fieldErrors).length > 0 ? { fieldErrors } : {}),
      retryable,
    },
  };
  res.status(status).json(payload);
}

export function createApiApp(deps: ServerAppDependencies = {}) {
  const app = express();
  const airQualityService = deps.airQualityService ?? createAirQualityService();
  const geminiService = deps.geminiService ?? createGeminiGuidanceService();
  const rateLimitMax = deps.rateLimitMax ?? 25;
  const rateLimitWindowMs = deps.rateLimitWindowMs ?? 5 * 60 * 1000;
  const maxRateLimitBuckets = deps.maxRateLimitBuckets ?? 1000;
  const buckets = new Map<string, RateLimitBucket>();

  const isProduction = process.env.NODE_ENV === 'production';
  const cspHeader = [
    "default-src 'self'",
    isProduction ? "script-src 'self'" : "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data:",
    "connect-src 'self' https://fonts.googleapis.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'self' https://*.google.com https://*.googleusercontent.com",
  ].join('; ');

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Security headers compatible with iframe preview hosting
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Content-Security-Policy', cspHeader);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  // Strict JSON payload cap to guard against oversized request bodies
  app.use(express.json({ limit: '16kb', strict: true }));

  // Verify same-origin on browser POST requests when an Origin header is supplied
  function sameOriginCheck(req: Request, res: Response, next: NextFunction): void {
    const originHeader = req.get('origin');
    if (!originHeader) {
      next();
      return;
    }

    const hostHeader = (
      (req.get('x-forwarded-host') || req.get('host') || '').split(',')[0] ?? ''
    )
      .trim()
      .toLowerCase();

    try {
      const parsedOrigin = new URL(originHeader);
      if (parsedOrigin.host.toLowerCase() !== hostHeader) {
        sendApiError(
          res,
          403,
          'FORBIDDEN_ORIGIN',
          'Cross-origin requests are not permitted for this endpoint.',
          false,
        );
        return;
      }
      next();
    } catch {
      sendApiError(
        res,
        403,
        'FORBIDDEN_ORIGIN',
        'Invalid request origin.',
        false,
      );
    }
  }

  // Lightweight per-IP rate limiter for API routes
  function rateLimitMiddleware(req: Request, res: Response, next: NextFunction): void {
    const now = Date.now();
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';

    if (buckets.size > maxRateLimitBuckets) {
      for (const [key, entry] of buckets.entries()) {
        if (entry.resetAt <= now) {
          buckets.delete(key);
        }
      }
      if (buckets.size > maxRateLimitBuckets) {
        const oldestKey = buckets.keys().next().value;
        if (oldestKey !== undefined) {
          buckets.delete(oldestKey);
        }
      }
    }

    const current = buckets.get(clientIp);
    if (!current || current.resetAt <= now) {
      buckets.set(clientIp, { count: 1, resetAt: now + rateLimitWindowMs });
      next();
      return;
    }

    if (current.count >= rateLimitMax) {
      const retryAfterSec = Math.max(1, Math.ceil((current.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      sendApiError(
        res,
        429,
        'RATE_LIMIT_EXCEEDED',
        'Too many requests in a short period. Please wait a minute before trying again.',
        true,
      );
      return;
    }

    current.count += 1;
    next();
  }

  app.get('/api/health', (_req: Request, res: Response) => {
    res.status(200).json({ status: 'ok' });
  });

  app.get(
    '/api/air-quality',
    rateLimitMiddleware,
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const rawCity = typeof req.query.city === 'string' ? req.query.city : '';
        const check = validateCityQuery(rawCity);

        if (!check.valid) {
          sendApiError(
            res,
            400,
            'VALIDATION_ERROR',
            check.error ?? 'Please enter a valid city name.',
            false,
            { city: check.error },
          );
          return;
        }

        const result: AirQualityLookupResult = await airQualityService.lookupCityAirQuality(
          check.value,
        );
        res.status(200).json(result);
      } catch (error) {
        next(error);
      }
    },
  );

  app.post(
    '/api/recommendations',
    sameOriginCheck,
    rateLimitMiddleware,
    async (req: Request, res: Response) => {
      const body = isRecord(req.body) ? req.body : undefined;
      const forceRefresh = body?.forceRefresh === true;
      const validation = validateProfileInput(body);

    if (!validation.valid || !validation.data) {
      sendApiError(
        res,
        400,
        'VALIDATION_ERROR',
        'Please review the highlighted fields before generating guidance.',
        false,
        validation.errors,
      );
      return;
    }

    const profile = validation.data;

    try {
      const airQuality = await airQualityService.lookupCityAirQuality(profile.city);

      let effectiveAqiValue: number | null = null;
      let effectiveAqiSource: 'manual' | 'live_us_aqi' | 'none' = 'none';

      if (profile.manualAqi !== null && profile.manualAqi !== undefined) {
        effectiveAqiValue = profile.manualAqi;
        effectiveAqiSource = 'manual';
      } else if (airQuality.status === 'available' && airQuality.usAqi !== null) {
        effectiveAqiValue = Math.round(airQuality.usAqi);
        effectiveAqiSource = 'live_us_aqi';
      }

      const classification = classifyUsAqi(effectiveAqiValue);

      const { plan, cached } = await geminiService.generateGuidance({
        profile,
        airQuality,
        effectiveAqi: effectiveAqiValue,
        effectiveAqiSource,
        classification,
        forceRefresh,
      });

      const responsePayload: GuidanceApiResponse = {
        plan,
        airQuality,
        effectiveAqi: {
          value: effectiveAqiValue,
          source: effectiveAqiSource,
          scale: effectiveAqiValue !== null ? 'US EPA AQI (0-500)' : 'Unavailable',
          classification,
        },
        generatedAt: new Date().toISOString(),
        cached,
      };

      res.status(200).json(responsePayload);
    } catch (error) {
      if (error instanceof GeminiServiceError) {
        sendApiError(res, error.httpStatus, error.code, error.message, error.retryable);
        return;
      }

      // Log only safe error metadata without secrets or raw request payloads
      const safeErrorName = error instanceof Error ? error.name : 'UnknownError';
      console.error(`[api/recommendations] Unhandled error: ${safeErrorName}`);

      sendApiError(
        res,
        500,
        'INTERNAL_ERROR',
        'Something went wrong while preparing your air-quality guidance. Please retry.',
        true,
      );
    }
  });

  // Handle malformed JSON request bodies cleanly
  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err instanceof SyntaxError && 'status' in err) {
      sendApiError(
        res,
        400,
        'INVALID_JSON',
        'Request body must be valid JSON.',
        false,
      );
      return;
    }

    if (
      err &&
      typeof err === 'object' &&
      'type' in err &&
      (err as { type?: string }).type === 'entity.too.large'
    ) {
      sendApiError(
        res,
        413,
        'PAYLOAD_TOO_LARGE',
        'Request payload exceeds the maximum allowed size.',
        false,
      );
      return;
    }

    next(err);
  });

  // Sanitized 404 handler for unknown /api/* endpoints
  app.use('/api', (_req: Request, res: Response) => {
    sendApiError(
      res,
      404,
      'NOT_FOUND',
      'API route not found.',
      false,
    );
  });

  // Final sanitized error handler for /api/* routes
  app.use('/api', (_err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    sendApiError(
      res,
      500,
      'INTERNAL_ERROR',
      'An unexpected server error occurred. Please retry.',
      true,
    );
  });

  return app;
}
