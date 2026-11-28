import type {
  AirQualityLookupResult,
  ApiErrorPayload,
  GuidanceApiResponse,
  UserProfileInput,
  ValidationFieldErrors,
} from '../../shared/types.ts';
import { isRecord } from '../../shared/validation.ts';

function isAirQualityLookupResult(value: unknown): value is AirQualityLookupResult {
  if (!isRecord(value)) return false;
  return (
    (value.status === 'available' || value.status === 'unavailable') &&
    typeof value.source === 'string' &&
    typeof value.fetchedAt === 'string'
  );
}

function isGuidanceApiResponse(value: unknown): value is GuidanceApiResponse {
  if (!isRecord(value)) return false;
  return (
    isRecord(value.plan) &&
    isAirQualityLookupResult(value.airQuality) &&
    isRecord(value.effectiveAqi) &&
    typeof value.generatedAt === 'string'
  );
}

export class ClientApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly retryable: boolean;
  readonly fieldErrors?: ValidationFieldErrors;

  constructor(
    code: string,
    message: string,
    status: number,
    retryable: boolean,
    fieldErrors?: ValidationFieldErrors,
  ) {
    super(message);
    this.name = 'ClientApiError';
    this.code = code;
    this.status = status;
    this.retryable = retryable;
    this.fieldErrors = fieldErrors;
  }
}

async function parseErrorResponse(response: Response): Promise<ClientApiError> {
  try {
    const body = (await response.json()) as Partial<ApiErrorPayload>;
    if (body?.error && typeof body.error.message === 'string') {
      return new ClientApiError(
        body.error.code || 'API_ERROR',
        body.error.message,
        response.status,
        Boolean(body.error.retryable),
        body.error.fieldErrors,
      );
    }
  } catch {
    // Response was not JSON; fall back to safe message below
  }

  return new ClientApiError(
    'HTTP_ERROR',
    'The server could not complete your request right now. Please try again.',
    response.status,
    response.status >= 500 || response.status === 429,
  );
}

export async function fetchLiveAirQuality(
  city: string,
  signal?: AbortSignal,
): Promise<AirQualityLookupResult> {
  const params = new URLSearchParams({ city });
  let response: Response;
  try {
    response = await fetch(`/api/air-quality?${params.toString()}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error;
    }
    throw new ClientApiError(
      'NETWORK_ERROR',
      'Could not reach the air-quality lookup service. Check your connection or enter a manual AQI reading.',
      0,
      true,
    );
  }

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  const rawData: unknown = await response.json();
  if (!isAirQualityLookupResult(rawData)) {
    throw new ClientApiError(
      'INVALID_SERVER_PAYLOAD',
      'Received an unexpected air-quality response format. Please retry or enter a manual AQI.',
      502,
      true,
    );
  }

  return rawData;
}

export async function requestGuidancePlan(
  profile: UserProfileInput,
  options: { forceRefresh?: boolean; signal?: AbortSignal } = {},
): Promise<GuidanceApiResponse> {
  let response: Response;
  try {
    response = await fetch('/api/recommendations', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        ...profile,
        forceRefresh: Boolean(options.forceRefresh),
      }),
      signal: options.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error;
    }
    throw new ClientApiError(
      'NETWORK_ERROR',
      'Unable to reach the guidance service. Your profile inputs are preserved — please retry when ready.',
      0,
      true,
    );
  }

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  const payload: unknown = await response.json();
  if (!isGuidanceApiResponse(payload)) {
    throw new ClientApiError(
      'INVALID_SERVER_PAYLOAD',
      'Received an incomplete response from the server. Please retry.',
      502,
      true,
    );
  }

  return payload;
}
