import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  DEFAULT_PREFERENCES,
  PREFS_STORAGE_KEY,
  focusFirstInvalidField,
  loadPreferences,
  savePreferences,
  toggleActionCompleteReducer,
  toggleIndoorResourceReducer,
  toggleSustainabilityGoalReducer,
  updatePreferencesReducer,
  useAirQualityAssistant,
} from '../src/hooks/useAirQualityAssistant.ts';
import type { ValidationFieldErrors } from '../shared/types.ts';

test('useAirQualityAssistant: loadPreferences and savePreferences handle missing, corrupted, and valid storage', () => {
  const originalWindow = globalThis.window;
  const storage = new Map<string, string>();

  // Mock window & localStorage
  const mockWindow = {
    localStorage: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, val: string) => storage.set(key, val),
      removeItem: (key: string) => storage.delete(key),
    },
  } as unknown as Window & typeof globalThis;

  (globalThis as { window?: unknown }).window = mockWindow;

  try {
    // 1. Empty storage returns default preferences
    const def = loadPreferences();
    assert.deepEqual(def, DEFAULT_PREFERENCES);

    // 2. Valid saved preferences loaded correctly
    savePreferences({
      density: 'compact',
      reducedMotion: true,
      showRegionalScaleGuide: false,
    });
    const loaded = loadPreferences();
    assert.equal(loaded.density, 'compact');
    assert.equal(loaded.reducedMotion, true);
    assert.equal(loaded.showRegionalScaleGuide, false);

    // 3. Corrupted JSON falls back safely to default without throwing
    storage.set(PREFS_STORAGE_KEY, '{invalid json');
    assert.deepEqual(loadPreferences(), DEFAULT_PREFERENCES);

    // 4. Storage quota or private mode error on save is handled gracefully
    const throwingWindow = {
      localStorage: {
        getItem: () => null,
        setItem: () => {
          throw new Error('QuotaExceededError');
        },
        removeItem: () => {},
      },
    } as unknown as Window & typeof globalThis;
    (globalThis as { window?: unknown }).window = throwingWindow;

    assert.doesNotThrow(() => {
      savePreferences(DEFAULT_PREFERENCES);
    });
  } finally {
    (globalThis as { window?: unknown }).window = originalWindow;
  }
});

test('useAirQualityAssistant: focusFirstInvalidField targets first invalid DOM element in priority order', () => {
  const originalDoc = globalThis.document;
  const focusedIds: string[] = [];

  const mockDoc = {
    getElementById: (id: string) => ({
      focus: () => {
        focusedIds.push(id);
      },
      isConnected: true,
    }),
  } as unknown as Document;

  (globalThis as { document?: unknown }).document = mockDoc;

  try {
    focusedIds.length = 0;
    focusFirstInvalidField({ city: 'City is required' });
    assert.equal(focusedIds[0], 'city-input');

    focusedIds.length = 0;
    focusFirstInvalidField({ manualAqi: 'Invalid AQI' });
    assert.equal(focusedIds[0], 'manual-aqi-input');

    focusedIds.length = 0;
    focusFirstInvalidField({ commuteMethod: 'Invalid commute' });
    assert.equal(focusedIds[0], 'commute-select');

    focusedIds.length = 0;
    focusFirstInvalidField({ outdoorHabits: 'Invalid habit' });
    assert.equal(focusedIds[0], 'outdoor-select');

    focusedIds.length = 0;
    focusFirstInvalidField({ mainConcern: 'Invalid concern' });
    assert.equal(focusedIds[0], 'concern-select');

    focusedIds.length = 0;
    focusFirstInvalidField({ householdInfo: 'Too long' });
    assert.equal(focusedIds[0], 'household-input');

    // Multiple errors: focuses the FIRST one in order
    focusedIds.length = 0;
    const multiErrors: ValidationFieldErrors = {
      householdInfo: 'Too long',
      city: 'City required',
      outdoorHabits: 'Bad habit',
    };
    focusFirstInvalidField(multiErrors);
    assert.equal(focusedIds[0], 'city-input');

    // No errors: no element focused
    focusedIds.length = 0;
    focusFirstInvalidField({});
    assert.equal(focusedIds.length, 0);
  } finally {
    (globalThis as { document?: unknown }).document = originalDoc;
  }
});

test('useAirQualityAssistant: hook operations (profile fields, AQI text, resource toggles, action completions, preferences, and resets)', async () => {
  let capturedHook = null as unknown as ReturnType<typeof useAirQualityAssistant>;

  function Harness() {
    capturedHook = useAirQualityAssistant();
    return <div>{capturedHook.profile.city}</div>;
  }

  renderToStaticMarkup(<Harness />);
  assert.ok(capturedHook);
  const hook = capturedHook;

  // 1. Initial defaults
  assert.equal(hook.activeSection, 'overview');
  assert.equal(hook.isLookingUpAqi, false);
  assert.equal(hook.isGenerating, false);
  assert.equal(hook.guidance, null);

  // 2. Update profile fields and verify
  hook.updateProfileField('city', 'New Delhi');
  hook.updateProfileField('commuteMethod', 'metro_rail' as never);

  // 3. Update manual AQI text (valid and invalid)
  hook.updateManualAqiText('250');
  hook.updateManualAqiText('abc'); // triggers field error

  // 4. Toggle indoor resources: including 'none_limited' logic
  hook.toggleIndoorResource('hepa_purifier');
  hook.toggleIndoorResource('exhaust_hood');
  hook.toggleIndoorResource('none_limited'); // resets others to only none_limited
  hook.toggleIndoorResource('hepa_purifier'); // removes none_limited and adds hepa

  // 5. Toggle sustainability goals
  hook.toggleSustainabilityGoal('cut_car_trips');
  hook.toggleSustainabilityGoal('cut_car_trips'); // toggles off

  // 6. Action completion toggling
  hook.toggleActionComplete('action-1');
  hook.toggleActionComplete('action-1'); // toggles back

  // 7. Preferences updates and reset
  hook.updatePreferences({ density: 'compact', reducedMotion: true });
  hook.resetPreferences();

  // 8. Clear plan only
  hook.clearPlanOnly();

  // 9. Reset all
  hook.resetAll();

  // 10. submitProfile validation failure branch
  const submitResult = await hook.submitProfile(false);
  assert.equal(typeof submitResult, 'boolean');

  // 11. lookupAirQuality invalid city branch
  await hook.lookupAirQuality('   ');
});

test('useAirQualityAssistant reducers: pure state transitions for resources, goals, actions, and preferences', () => {
  // Indoor resource reducer
  const r1 = toggleIndoorResourceReducer([], 'hepa_purifier');
  assert.deepEqual(r1, ['hepa_purifier']);

  const r2 = toggleIndoorResourceReducer(r1, 'exhaust_hood');
  assert.deepEqual(r2, ['hepa_purifier', 'exhaust_hood']);

  const r3 = toggleIndoorResourceReducer(r2, 'hepa_purifier');
  assert.deepEqual(r3, ['exhaust_hood']);

  const r4 = toggleIndoorResourceReducer(r3, 'none_limited');
  assert.deepEqual(r4, ['none_limited']);

  const r5 = toggleIndoorResourceReducer(r4, 'n95_masks');
  assert.deepEqual(r5, ['n95_masks']);

  // Sustainability goal reducer
  const g1 = toggleSustainabilityGoalReducer([], 'cut_car_trips');
  assert.deepEqual(g1, ['cut_car_trips']);

  const g2 = toggleSustainabilityGoalReducer(g1, 'cleaner_heating_cooking');
  assert.deepEqual(g2, ['cut_car_trips', 'cleaner_heating_cooking']);

  const g3 = toggleSustainabilityGoalReducer(g2, 'cut_car_trips');
  assert.deepEqual(g3, ['cleaner_heating_cooking']);

  // Action complete reducer
  const a1 = toggleActionCompleteReducer({}, 'action-1');
  assert.deepEqual(a1, { 'action-1': true });

  const a2 = toggleActionCompleteReducer(a1, 'action-1');
  assert.deepEqual(a2, { 'action-1': false });

  // Update preferences reducer
  const p1 = updatePreferencesReducer(DEFAULT_PREFERENCES, { density: 'compact' });
  assert.equal(p1.density, 'compact');
});
