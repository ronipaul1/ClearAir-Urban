import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  AirQualityLookupResult,
  DashboardSection,
  GuidanceApiResponse,
  IndoorResource,
  SustainabilityGoal,
  UserPreferences,
  UserProfileInput,
  ValidationFieldErrors,
} from '../../shared/types.ts';
import {
  validateCityQuery,
  validateManualAqi,
  validateProfileInput,
} from '../../shared/validation.ts';
import { DEFAULT_PROFILE } from '../constants/options.ts';
import {
  ClientApiError,
  fetchLiveAirQuality,
  requestGuidancePlan,
} from '../services/api.ts';

export const PREFS_STORAGE_KEY = 'clearair_urban_ui_prefs_v1';

export const DEFAULT_PREFERENCES: UserPreferences = {
  density: 'comfortable',
  reducedMotion: false,
  showRegionalScaleGuide: true,
};

export const FIELD_ELEMENT_IDS: Readonly<Record<keyof ValidationFieldErrors, string>> = {
  city: 'city-input',
  manualAqi: 'manual-aqi-input',
  commuteMethod: 'commute-select',
  outdoorHabits: 'outdoor-select',
  mainConcern: 'concern-select',
  householdInfo: 'household-input',
  indoorResources: 'city-input',
  sustainabilityGoals: 'city-input',
};

export function focusFirstInvalidField(errors: ValidationFieldErrors): void {
  if (typeof document === 'undefined') return;
  const order: (keyof ValidationFieldErrors)[] = [
    'city',
    'manualAqi',
    'commuteMethod',
    'outdoorHabits',
    'mainConcern',
    'householdInfo',
  ];
  for (const field of order) {
    if (errors[field]) {
      const el = document.getElementById(FIELD_ELEMENT_IDS[field]);
      if (el && typeof (el as { focus?: () => void }).focus === 'function') {
        (el as { focus: () => void }).focus();
      }
      break;
    }
  }
}

export function loadPreferences(): UserPreferences {
  if (typeof window === 'undefined') return DEFAULT_PREFERENCES;
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    return {
      density: parsed.density === 'compact' ? 'compact' : 'comfortable',
      reducedMotion: Boolean(parsed.reducedMotion),
      showRegionalScaleGuide:
        typeof parsed.showRegionalScaleGuide === 'boolean'
          ? parsed.showRegionalScaleGuide
          : true,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function savePreferences(next: UserPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota or private-mode errors gracefully
  }
}

export interface AssistantErrorState {
  code: string;
  message: string;
  retryable: boolean;
}

export function toggleIndoorResourceReducer(
  prev: readonly IndoorResource[],
  resource: IndoorResource,
): IndoorResource[] {
  const exists = prev.includes(resource);
  if (exists) {
    return prev.filter((item) => item !== resource);
  }
  if (resource === 'none_limited') {
    return ['none_limited'];
  }
  return [...prev.filter((item) => item !== 'none_limited'), resource];
}

export function toggleSustainabilityGoalReducer(
  prev: readonly SustainabilityGoal[],
  goal: SustainabilityGoal,
): SustainabilityGoal[] {
  const exists = prev.includes(goal);
  return exists ? prev.filter((item) => item !== goal) : [...prev, goal];
}

export function toggleActionCompleteReducer(
  prev: Readonly<Record<string, boolean>>,
  actionId: string,
): Record<string, boolean> {
  return { ...prev, [actionId]: !prev[actionId] };
}

export function updatePreferencesReducer(
  prev: UserPreferences,
  partial: Partial<UserPreferences>,
): UserPreferences {
  const next = { ...prev, ...partial };
  savePreferences(next);
  return next;
}

export function useAirQualityAssistant(
  initialSection: DashboardSection = 'overview',
  initialProfile: UserProfileInput = DEFAULT_PROFILE,
) {
  const [activeSection, setActiveSection] = useState<DashboardSection>(initialSection);
  const [profile, setProfile] = useState<UserProfileInput>(initialProfile);
  const [manualAqiText, setManualAqiText] = useState<string>('');
  const [fieldErrors, setFieldErrors] = useState<ValidationFieldErrors>({});

  const [liveAirQuality, setLiveAirQuality] = useState<AirQualityLookupResult | null>(null);
  const [isLookingUpAqi, setIsLookingUpAqi] = useState(false);
  const [aqiLookupError, setAqiLookupError] = useState<string | null>(null);

  const [guidance, setGuidance] = useState<GuidanceApiResponse | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationError, setGenerationError] = useState<AssistantErrorState | null>(null);
  const [statusAnnouncement, setStatusAnnouncement] = useState<string>('');

  const [completedActions, setCompletedActions] = useState<Record<string, boolean>>({});
  const [preferences, setPreferences] = useState<UserPreferences>(loadPreferences);

  const aqiAbortRef = useRef<AbortController | null>(null);
  const planAbortRef = useRef<AbortController | null>(null);
  const aqiRequestSeqRef = useRef(0);
  const planRequestSeqRef = useRef(0);
  const isSubmittingRef = useRef(false);

  useEffect(() => {
    return () => {
      aqiAbortRef.current?.abort();
      planAbortRef.current?.abort();
    };
  }, []);

  const updateProfileField = useCallback(
    <K extends keyof UserProfileInput>(field: K, value: UserProfileInput[K]) => {
      setProfile((prev) => ({ ...prev, [field]: value }));
      setFieldErrors((prev) => {
        if (!prev[field]) return prev;
        const next = { ...prev };
        delete next[field];
        return next;
      });
    },
    [],
  );

  const updateManualAqiText = useCallback((value: string) => {
    setManualAqiText(value);
    const check = validateManualAqi(value);
    setFieldErrors((prev) => {
      if (check.valid) {
        if (!prev.manualAqi) return prev;
        const next = { ...prev };
        delete next.manualAqi;
        return next;
      }
      return { ...prev, manualAqi: check.error };
    });
    if (check.valid) {
      setProfile((prev) => ({ ...prev, manualAqi: check.value }));
    }
  }, []);

  const toggleIndoorResource = useCallback((resource: IndoorResource) => {
    setProfile((prev) => ({
      ...prev,
      indoorResources: toggleIndoorResourceReducer(prev.indoorResources, resource),
    }));
  }, []);

  const toggleSustainabilityGoal = useCallback((goal: SustainabilityGoal) => {
    setProfile((prev) => ({
      ...prev,
      sustainabilityGoals: toggleSustainabilityGoalReducer(prev.sustainabilityGoals, goal),
    }));
  }, []);

  const lookupAirQuality = useCallback(
    async (overrideCity?: string) => {
      const cityToQuery = overrideCity ?? profile.city;
      const check = validateCityQuery(cityToQuery);
      if (!check.valid) {
        setFieldErrors((prev) => ({ ...prev, city: check.error }));
        setAqiLookupError(check.error ?? 'Please enter a valid city name.');
        return;
      }

      aqiAbortRef.current?.abort();
      const controller = new AbortController();
      aqiAbortRef.current = controller;
      const requestId = ++aqiRequestSeqRef.current;

      setIsLookingUpAqi(true);
      setAqiLookupError(null);
      setStatusAnnouncement(`Checking live air quality for ${check.value}.`);

      try {
        const result = await fetchLiveAirQuality(check.value, controller.signal);
        if (requestId !== aqiRequestSeqRef.current) return;
        setLiveAirQuality(result);
        if (result.status === 'available') {
          setStatusAnnouncement(
            `Live air-quality data loaded for ${result.resolvedLocation}.`,
          );
        } else {
          setStatusAnnouncement(
            `Live air-quality data is unavailable for ${check.value}. You may enter a manual AQI reading.`,
          );
        }
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return;
        }
        if (requestId !== aqiRequestSeqRef.current) return;
        const message =
          error instanceof ClientApiError
            ? error.message
            : 'Unable to check live air quality right now.';
        setAqiLookupError(message);
        setStatusAnnouncement(message);
      } finally {
        if (requestId === aqiRequestSeqRef.current) {
          setIsLookingUpAqi(false);
        }
      }
    },
    [profile.city],
  );

  const submitProfile = useCallback(
    async (forceRefresh = false): Promise<boolean> => {
      if (isSubmittingRef.current && !forceRefresh) {
        return false;
      }

      const candidate = {
        ...profile,
        manualAqi: manualAqiText.trim() === '' ? null : manualAqiText.trim(),
      };

      const validation = validateProfileInput(candidate);
      if (!validation.valid || !validation.data) {
        setFieldErrors(validation.errors);
        setGenerationError({
          code: 'VALIDATION_ERROR',
          message: 'Please fix the highlighted form fields before generating your plan.',
          retryable: false,
        });
        setStatusAnnouncement('Form validation failed. Please review highlighted fields.');
        focusFirstInvalidField(validation.errors);
        return false;
      }

      planAbortRef.current?.abort();
      const controller = new AbortController();
      planAbortRef.current = controller;
      const requestId = ++planRequestSeqRef.current;
      isSubmittingRef.current = true;

      setFieldErrors({});
      setGenerationError(null);
      setIsGenerating(true);
      setStatusAnnouncement(`Generating personalized air-quality plan for ${validation.data.city}.`);

      try {
        const response = await requestGuidancePlan(validation.data, {
          forceRefresh,
          signal: controller.signal,
        });
        if (requestId !== planRequestSeqRef.current) {
          return false;
        }
        setGuidance(response);
        setLiveAirQuality(response.airQuality);
        setCompletedActions({});
        setStatusAnnouncement(
          `Personalized air-quality guidance ready for ${validation.data.city}.`,
        );
        return true;
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          return false;
        }
        if (requestId !== planRequestSeqRef.current) {
          return false;
        }
        if (error instanceof ClientApiError) {
          if (error.fieldErrors) {
            setFieldErrors(error.fieldErrors);
          }
          setGenerationError({
            code: error.code,
            message: error.message,
            retryable: error.retryable,
          });
          setStatusAnnouncement(`Error generating guidance: ${error.message}`);
        } else {
          const fallbackMsg =
            'Unable to generate air-quality guidance right now. Your inputs have been preserved.';
          setGenerationError({
            code: 'UNKNOWN_ERROR',
            message: fallbackMsg,
            retryable: true,
          });
          setStatusAnnouncement(fallbackMsg);
        }
        return false;
      } finally {
        if (requestId === planRequestSeqRef.current) {
          isSubmittingRef.current = false;
          setIsGenerating(false);
        }
      }
    },
    [profile, manualAqiText],
  );

  const resetAll = useCallback(() => {
    aqiRequestSeqRef.current += 1;
    planRequestSeqRef.current += 1;
    isSubmittingRef.current = false;
    aqiAbortRef.current?.abort();
    planAbortRef.current?.abort();
    setProfile(DEFAULT_PROFILE);
    setManualAqiText('');
    setFieldErrors({});
    setLiveAirQuality(null);
    setAqiLookupError(null);
    setGuidance(null);
    setGenerationError(null);
    setCompletedActions({});
    setIsLookingUpAqi(false);
    setIsGenerating(false);
    setStatusAnnouncement('Profile inputs and guidance plan have been reset.');
  }, []);

  const clearPlanOnly = useCallback(() => {
    setGuidance(null);
    setGenerationError(null);
    setCompletedActions({});
    setStatusAnnouncement('Current guidance plan cleared. Your profile inputs remain intact.');
  }, []);

  const toggleActionComplete = useCallback((actionId: string) => {
    setCompletedActions((prev) => toggleActionCompleteReducer(prev, actionId));
  }, []);

  const updatePreferences = useCallback((partial: Partial<UserPreferences>) => {
    setPreferences((prev) => updatePreferencesReducer(prev, partial));
  }, []);

  const resetPreferences = useCallback(() => {
    setPreferences(DEFAULT_PREFERENCES);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(PREFS_STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
    }
    setStatusAnnouncement('Display preferences restored to default settings.');
  }, []);

  return {
    activeSection,
    setActiveSection,
    profile,
    manualAqiText,
    fieldErrors,
    liveAirQuality,
    isLookingUpAqi,
    aqiLookupError,
    guidance,
    isGenerating,
    generationError,
    statusAnnouncement,
    completedActions,
    preferences,
    updateProfileField,
    updateManualAqiText,
    toggleIndoorResource,
    toggleSustainabilityGoal,
    lookupAirQuality,
    submitProfile,
    resetAll,
    clearPlanOnly,
    toggleActionComplete,
    updatePreferences,
    resetPreferences,
  };
}
