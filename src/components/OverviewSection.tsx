import { ArrowRight, RefreshCw } from 'lucide-react';
import type {
  AirQualityLookupResult,
  DashboardSection,
  GuidanceApiResponse,
  IndoorResource,
  SustainabilityGoal,
  UserProfileInput,
  ValidationFieldErrors,
} from '../../shared/types.ts';
import type { AssistantErrorState } from '../hooks/useAirQualityAssistant.ts';
import { AqiStatusPanel } from './AqiStatusPanel.tsx';
import { LoadingSkeleton } from './LoadingSkeleton.tsx';
import { ProfileForm } from './ProfileForm.tsx';

interface OverviewSectionProps {
  profile: UserProfileInput;
  manualAqiText: string;
  fieldErrors: ValidationFieldErrors;
  liveAirQuality: AirQualityLookupResult | null;
  isLookingUpAqi: boolean;
  aqiLookupError: string | null;
  guidance: GuidanceApiResponse | null;
  isGenerating: boolean;
  generationError: AssistantErrorState | null;
  compact: boolean;
  onUpdateField: <K extends keyof UserProfileInput>(
    field: K,
    value: UserProfileInput[K],
  ) => void;
  onUpdateManualAqi: (value: string) => void;
  onToggleIndoorResource: (resource: IndoorResource) => void;
  onToggleSustainabilityGoal: (goal: SustainabilityGoal) => void;
  onLookupAqi: (overrideCity?: string) => void;
  onSubmit: (forceRefresh?: boolean) => void;
  onReset: () => void;
  onNavigate: (section: DashboardSection) => void;
}

export function OverviewSection({
  profile,
  manualAqiText,
  fieldErrors,
  liveAirQuality,
  isLookingUpAqi,
  aqiLookupError,
  guidance,
  isGenerating,
  generationError,
  compact,
  onUpdateField,
  onUpdateManualAqi,
  onToggleIndoorResource,
  onToggleSustainabilityGoal,
  onLookupAqi,
  onSubmit,
  onReset,
  onNavigate,
}: OverviewSectionProps) {
  const totalDailyActions = guidance
    ? guidance.plan.morning_actions.length +
      guidance.plan.midday_actions.length +
      guidance.plan.evening_actions.length
    : 0;

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F2426]">
          Urban Air Quality &amp; Winter Smog Assistant
        </h1>
        <p className="text-sm sm:text-base text-[#42585A] max-w-3xl leading-relaxed">
          Build a practical, exposure-first daily plan for your household—combining real air-quality readings when available with low-emission routines, safer indoor air practices, and clear environmental trade-offs.
        </p>
      </div>

      <AqiStatusPanel
        airQuality={liveAirQuality}
        manualAqi={profile.manualAqi}
        isLookingUp={isLookingUpAqi}
        lookupError={aqiLookupError}
        compact={compact}
      />

      {generationError && (
        <section
          role="alert"
          aria-labelledby="generation-error-title"
          className="bg-[#FEF2F2] border border-[#FECACA] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
        >
          <div className="space-y-1">
            <h2 id="generation-error-title" className="text-sm font-bold text-[#991B1B]">
              Could not generate air-quality plan
            </h2>
            <p className="text-sm text-[#7F1D1D]">{generationError.message}</p>
          </div>
          {generationError.retryable && (
            <button
              type="button"
              onClick={() => onSubmit(true)}
              disabled={isGenerating}
              className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 text-sm font-medium text-white bg-[#991B1B] hover:bg-[#7F1D1D] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              <span>Retry Request</span>
            </button>
          )}
        </section>
      )}

      {isGenerating && (
        <LoadingSkeleton message={`Generating personalized winter smog guidance for ${profile.city || 'your location'}...`} />
      )}

      {!isGenerating && guidance && (
        <section
          aria-labelledby="plan-summary-heading"
          className="bg-white border border-[#DCE5E3] rounded-xl overflow-hidden"
        >
          <div className={`${compact ? 'p-4' : 'p-6'} border-b border-[#E4ECEA] flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4`}>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#42585A]">
                <span className="font-semibold text-[#0F766E]">Personalized Guidance Ready</span>
                <span aria-hidden="true">·</span>
                <span>{profile.city}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {new Date(guidance.generatedAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
              <h2 id="plan-summary-heading" className="text-lg font-bold text-[#0F2426]">
                Executive Summary
              </h2>
            </div>

            <button
              type="button"
              onClick={() => onSubmit(true)}
              className="inline-flex items-center justify-center gap-2 min-h-[40px] px-3.5 py-2 text-xs font-medium text-[#0F2426] bg-[#EDF5F3] hover:bg-[#DFECE9] border border-[#C8D6D4] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#0F766E]" aria-hidden="true" />
              <span>Regenerate</span>
            </button>
          </div>

          <div className={`${compact ? 'p-4 space-y-4' : 'p-6 space-y-5'}`}>
            <p className="text-sm sm:text-base text-[#0F2426] leading-relaxed">
              {guidance.plan.summary}
            </p>
            <p className="text-sm text-[#42585A] leading-relaxed">
              {guidance.plan.pollution_context}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-px bg-[#E4ECEA] border border-[#E4ECEA] rounded-lg overflow-hidden">
              {(
                [
                  {
                    section: 'daily-plan' as DashboardSection,
                    label: 'Daily Routine',
                    count: `${totalDailyActions} actions`,
                  },
                  {
                    section: 'indoor-air' as DashboardSection,
                    label: 'Indoor Air',
                    count: `${guidance.plan.indoor_air_quality.length} strategies`,
                  },
                  {
                    section: 'sustainability' as DashboardSection,
                    label: 'Alternatives',
                    count: `${guidance.plan.sustainable_alternatives.length} options`,
                  },
                  {
                    section: 'impact' as DashboardSection,
                    label: 'Env. Impact',
                    count: `${guidance.plan.environmental_impact.length} breakdowns`,
                  },
                  {
                    section: 'safety' as DashboardSection,
                    label: 'Safety Notes',
                    count: `${guidance.plan.safety_notes.length} advisories`,
                  },
                ] as const
              ).map((item) => (
                <button
                  key={item.section}
                  type="button"
                  onClick={() => onNavigate(item.section)}
                  className="bg-[#FAFDFC] hover:bg-[#EDF5F3] p-3.5 text-left transition-colors flex flex-col justify-between gap-2 min-h-[76px]"
                >
                  <span className="text-xs font-medium text-[#42585A]">{item.label}</span>
                  <span className="flex items-center justify-between gap-2 text-sm font-semibold text-[#0F2426]">
                    <span className="font-mono tabular-nums">{item.count}</span>
                    <ArrowRight className="w-4 h-4 text-[#0F766E] shrink-0" aria-hidden="true" />
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      <ProfileForm
        profile={profile}
        manualAqiText={manualAqiText}
        fieldErrors={fieldErrors}
        isLookingUpAqi={isLookingUpAqi}
        isGenerating={isGenerating}
        compact={compact}
        onUpdateField={onUpdateField}
        onUpdateManualAqi={onUpdateManualAqi}
        onToggleIndoorResource={onToggleIndoorResource}
        onToggleSustainabilityGoal={onToggleSustainabilityGoal}
        onLookupAqi={onLookupAqi}
        onSubmit={() => onSubmit(false)}
        onReset={onReset}
      />
    </div>
  );
}
