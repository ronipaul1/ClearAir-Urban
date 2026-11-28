import type { FormEvent } from 'react';
import { RefreshCw, RotateCcw, Search } from 'lucide-react';
import type {
  CommuteMethod,
  IndoorResource,
  MainConcern,
  OutdoorHabit,
  SustainabilityGoal,
  UserProfileInput,
  ValidationFieldErrors,
} from '../../shared/types.ts';
import { INPUT_LIMITS } from '../../shared/validation.ts';
import {
  COMMUTE_OPTIONS,
  INDOOR_RESOURCE_OPTIONS,
  MAIN_CONCERN_OPTIONS,
  OUTDOOR_HABIT_OPTIONS,
  QUICK_EXAMPLE_CITIES,
  SUSTAINABILITY_GOAL_OPTIONS,
} from '../constants/options.ts';

interface ProfileFormProps {
  profile: UserProfileInput;
  manualAqiText: string;
  fieldErrors: ValidationFieldErrors;
  isLookingUpAqi: boolean;
  isGenerating: boolean;
  compact?: boolean;
  onUpdateField: <K extends keyof UserProfileInput>(
    field: K,
    value: UserProfileInput[K],
  ) => void;
  onUpdateManualAqi: (value: string) => void;
  onToggleIndoorResource: (resource: IndoorResource) => void;
  onToggleSustainabilityGoal: (goal: SustainabilityGoal) => void;
  onLookupAqi: (overrideCity?: string) => void;
  onSubmit: () => void;
  onReset: () => void;
}

export function ProfileForm({
  profile,
  manualAqiText,
  fieldErrors,
  isLookingUpAqi,
  isGenerating,
  compact = false,
  onUpdateField,
  onUpdateManualAqi,
  onToggleIndoorResource,
  onToggleSustainabilityGoal,
  onLookupAqi,
  onSubmit,
  onReset,
}: ProfileFormProps) {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit();
  };

  const householdLength = (profile.householdInfo ?? '').length;

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-labelledby="profile-form-heading"
      className="bg-white border border-[#DCE5E3] rounded-xl overflow-hidden"
    >
      <div className={`${compact ? 'p-4' : 'p-6'} border-b border-[#E4ECEA]`}>
        <h2 id="profile-form-heading" className="text-lg font-bold text-[#0F2426]">
          Personalize Your Air-Quality Plan
        </h2>
        <p className="mt-1 text-sm text-[#42585A]">
          Share your location and daily routine to receive smog-aware actions. Optional fields stay optional and no personal identity details are required.
        </p>
      </div>

      <div className={`${compact ? 'p-4 space-y-5' : 'p-6 space-y-6'}`}>
        {/* Location & Live AQI lookup */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
          <div className="md:col-span-8 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="city-input" className="text-sm font-medium text-[#0F2426]">
                City or location <span className="text-[#991B1B]">(required)</span>
              </label>
              <span className="text-xs font-mono tabular-nums text-[#5A7477]">
                {profile.city.length}/{INPUT_LIMITS.CITY_MAX}
              </span>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                id="city-input"
                name="city"
                type="text"
                required
                maxLength={INPUT_LIMITS.CITY_MAX}
                value={profile.city}
                onChange={(event) => onUpdateField('city', event.target.value)}
                placeholder="e.g., New Delhi, Lahore, Salt Lake City, Milan"
                aria-invalid={Boolean(fieldErrors.city)}
                aria-describedby={fieldErrors.city ? 'city-error city-help' : 'city-help'}
                className={`flex-1 min-h-[42px] px-3.5 py-2 text-sm text-[#0F2426] bg-white border rounded-lg placeholder:text-[#556B6E] ${
                  fieldErrors.city ? 'border-[#DC2626]' : 'border-[#C8D6D4]'
                }`}
              />
              <button
                type="button"
                onClick={() => onLookupAqi()}
                disabled={isLookingUpAqi || isGenerating}
                className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 text-sm font-medium text-[#0F2426] bg-[#EDF5F3] hover:bg-[#DFECE9] disabled:opacity-60 border border-[#C8D6D4] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Search className="w-4 h-4 text-[#0F766E]" aria-hidden="true" />
                <span>{isLookingUpAqi ? 'Checking...' : 'Check Live AQI'}</span>
              </button>
            </div>
            <p id="city-help" className="text-xs text-[#42585A]">
              Used to check real-time modelled air quality and regional winter smog context.
            </p>
            {fieldErrors.city && (
              <p id="city-error" role="alert" className="text-xs font-medium text-[#991B1B]">
                {fieldErrors.city}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 pt-1 text-xs text-[#42585A]">
              <span>Quick examples:</span>
              {QUICK_EXAMPLE_CITIES.map((exampleCity) => (
                <button
                  key={exampleCity}
                  type="button"
                  onClick={() => {
                    onUpdateField('city', exampleCity);
                    onLookupAqi(exampleCity);
                  }}
                  className="inline-flex items-center min-h-[28px] px-1.5 py-1 text-[#0F766E] hover:text-[#0B5550] underline underline-offset-2 font-medium whitespace-nowrap rounded"
                >
                  {exampleCity}
                </button>
              ))}
            </div>
          </div>

          <div className="md:col-span-4 space-y-1.5">
            <label htmlFor="manual-aqi-input" className="block text-sm font-medium text-[#0F2426]">
              Manual AQI reading <span className="font-normal text-[#5A7477]">(optional)</span>
            </label>
            <input
              id="manual-aqi-input"
              name="manualAqi"
              type="text"
              inputMode="numeric"
              value={manualAqiText}
              onChange={(event) => onUpdateManualAqi(event.target.value)}
              placeholder="0–500 (US EPA scale)"
              aria-invalid={Boolean(fieldErrors.manualAqi)}
              aria-describedby={fieldErrors.manualAqi ? 'aqi-error aqi-help' : 'aqi-help'}
              className={`w-full min-h-[42px] px-3.5 py-2 text-sm font-mono tabular-nums text-[#0F2426] bg-white border rounded-lg placeholder:font-sans placeholder:text-[#556B6E] ${
                fieldErrors.manualAqi ? 'border-[#DC2626]' : 'border-[#C8D6D4]'
              }`}
            />
            <p id="aqi-help" className="text-xs text-[#42585A]">
              Overrides live data if you have a local reference monitor or home sensor.
            </p>
            {fieldErrors.manualAqi && (
              <p id="aqi-error" role="alert" className="text-xs font-medium text-[#991B1B]">
                {fieldErrors.manualAqi}
              </p>
            )}
          </div>
        </div>

        {/* Commute, Outdoor Habits, Main Concern */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-[#E4ECEA]">
          <div className="space-y-1.5">
            <label htmlFor="commute-select" className="block text-sm font-medium text-[#0F2426]">
              Commute method
            </label>
            <select
              id="commute-select"
              name="commuteMethod"
              value={profile.commuteMethod}
              onChange={(event) =>
                onUpdateField('commuteMethod', event.target.value as CommuteMethod)
              }
              aria-invalid={Boolean(fieldErrors.commuteMethod)}
              className="w-full min-h-[42px] px-3 py-2 text-sm text-[#0F2426] bg-white border border-[#C8D6D4] rounded-lg"
            >
              {COMMUTE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            {fieldErrors.commuteMethod && (
              <p role="alert" className="text-xs font-medium text-[#991B1B]">
                {fieldErrors.commuteMethod}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="outdoor-select" className="block text-sm font-medium text-[#0F2426]">
              Outdoor activity habits
            </label>
            <select
              id="outdoor-select"
              name="outdoorHabits"
              value={profile.outdoorHabits}
              onChange={(event) =>
                onUpdateField('outdoorHabits', event.target.value as OutdoorHabit)
              }
              aria-invalid={Boolean(fieldErrors.outdoorHabits)}
              className="w-full min-h-[42px] px-3 py-2 text-sm text-[#0F2426] bg-white border border-[#C8D6D4] rounded-lg"
            >
              {OUTDOOR_HABIT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            {fieldErrors.outdoorHabits && (
              <p role="alert" className="text-xs font-medium text-[#991B1B]">
                {fieldErrors.outdoorHabits}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="concern-select" className="block text-sm font-medium text-[#0F2426]">
              Main concern
            </label>
            <select
              id="concern-select"
              name="mainConcern"
              value={profile.mainConcern}
              onChange={(event) =>
                onUpdateField('mainConcern', event.target.value as MainConcern)
              }
              aria-invalid={Boolean(fieldErrors.mainConcern)}
              className="w-full min-h-[42px] px-3 py-2 text-sm text-[#0F2426] bg-white border border-[#C8D6D4] rounded-lg"
            >
              {MAIN_CONCERN_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            {fieldErrors.mainConcern && (
              <p role="alert" className="text-xs font-medium text-[#991B1B]">
                {fieldErrors.mainConcern}
              </p>
            )}
          </div>
        </div>

        {/* Optional household context */}
        <div className="space-y-1.5 pt-2 border-t border-[#E4ECEA]">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="household-input" className="text-sm font-medium text-[#0F2426]">
              Household or lifestyle context{' '}
              <span className="font-normal text-[#5A7477]">(optional)</span>
            </label>
            <span className="text-xs font-mono tabular-nums text-[#5A7477]">
              {householdLength}/{INPUT_LIMITS.HOUSEHOLD_MAX}
            </span>
          </div>
          <textarea
            id="household-input"
            name="householdInfo"
            rows={2}
            maxLength={INPUT_LIMITS.HOUSEHOLD_MAX}
            value={profile.householdInfo ?? ''}
            onChange={(event) => onUpdateField('householdInfo', event.target.value)}
            placeholder="e.g., Family of four with school-age children in an apartment near a main road, gas stove, winter heating"
            aria-invalid={Boolean(fieldErrors.householdInfo)}
            aria-describedby={fieldErrors.householdInfo ? 'household-error household-help' : 'household-help'}
            className={`w-full px-3.5 py-2 text-sm text-[#0F2426] bg-white border rounded-lg placeholder:text-[#556B6E] ${
              fieldErrors.householdInfo ? 'border-[#DC2626]' : 'border-[#C8D6D4]'
            }`}
          />
          <p id="household-help" className="text-xs text-[#42585A]">
            Do not include names, street addresses, or private medical records — general household context is enough.
          </p>
          {fieldErrors.householdInfo && (
            <p id="household-error" role="alert" className="text-xs font-medium text-[#991B1B]">
              {fieldErrors.householdInfo}
            </p>
          )}
        </div>

        {/* Optional checkboxes: Indoor Resources & Sustainability Goals */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2 border-t border-[#E4ECEA]">
          <fieldset className="space-y-2.5">
            <legend className="text-sm font-medium text-[#0F2426]">
              Available indoor air-quality resources{' '}
              <span className="font-normal text-[#5A7477]">(optional)</span>
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {INDOOR_RESOURCE_OPTIONS.map((option) => {
                const checked = profile.indoorResources.includes(option.value);
                return (
                  <label
                    key={option.value}
                    className={`flex items-start gap-2.5 p-2.5 min-h-[42px] rounded-lg border text-sm cursor-pointer transition-colors ${
                      checked
                        ? 'bg-[#EEF7F5] border-[#0F766E] text-[#0F2426]'
                        : 'bg-white border-[#DCE5E3] text-[#334E52] hover:bg-[#FAFDFC]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => onToggleIndoorResource(option.value)}
                      className="mt-0.5 h-4 w-4 accent-[#0F766E] shrink-0"
                    />
                    <span className="leading-snug">{option.label}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <fieldset className="space-y-2.5">
            <legend className="text-sm font-medium text-[#0F2426]">
              Preferred sustainability goals{' '}
              <span className="font-normal text-[#5A7477]">(optional)</span>
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {SUSTAINABILITY_GOAL_OPTIONS.map((option) => {
                const checked = profile.sustainabilityGoals.includes(option.value);
                return (
                  <label
                    key={option.value}
                    className={`flex items-start gap-2.5 p-2.5 min-h-[42px] rounded-lg border text-sm cursor-pointer transition-colors ${
                      checked
                        ? 'bg-[#EEF7F5] border-[#0F766E] text-[#0F2426]'
                        : 'bg-white border-[#DCE5E3] text-[#334E52] hover:bg-[#FAFDFC]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => onToggleSustainabilityGoal(option.value)}
                      className="mt-0.5 h-4 w-4 accent-[#0F766E] shrink-0"
                    />
                    <span className="leading-snug">{option.label}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        </div>

        {/* Form Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#E4ECEA]">
          <button
            type="button"
            onClick={onReset}
            disabled={isGenerating}
            className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 text-sm font-medium text-[#334E52] bg-white hover:bg-[#F3F8F7] border border-[#C8D6D4] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Reset Form</span>
          </button>

          <button
            type="submit"
            disabled={isGenerating}
            className="inline-flex items-center justify-center gap-2 min-h-[42px] px-5 py-2 text-sm font-medium text-white bg-[#0F766E] hover:bg-[#0D5C63] disabled:opacity-60 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            {isGenerating && <RefreshCw className="w-4 h-4 animate-spin" aria-hidden="true" />}
            <span>{isGenerating ? 'Generating Guidance...' : 'Generate Air-Quality Plan'}</span>
          </button>
        </div>
      </div>
    </form>
  );
}
