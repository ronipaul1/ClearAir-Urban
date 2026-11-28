import type { GuidanceApiResponse } from '../../shared/types.ts';
import { SAFETY_URGENCY_LABELS } from '../constants/options.ts';

interface SafetyGuidanceSectionProps {
  guidance: GuidanceApiResponse | null;
  compact: boolean;
  onGoToOverview: () => void;
}

const EVERGREEN_SAFETY_FOUNDATIONS = [
  {
    title: 'General guidance is not medical advice',
    detail:
      'ClearAir Urban provides general environmental and exposure-reduction information. It does not diagnose medical conditions, prescribe treatments, or replace guidance from a licensed healthcare professional.',
  },
  {
    title: 'When to seek prompt professional medical care',
    detail:
      'Seek medical evaluation immediately if anyone experiences persistent shortness of breath, wheezing, chest tightness or pain, dizziness, unusual fatigue, or worsening asthma or cardiac symptoms during poor air quality.',
  },
  {
    title: 'Extra care for vulnerable populations',
    detail:
      'Infants, children, older adults, pregnant individuals, outdoor workers, and people with asthma, COPD, or cardiovascular conditions face higher risk at lower AQI thresholds and should follow their clinician-approved action plans.',
  },
  {
    title: 'Verify official local advisories',
    detail:
      'Modelled or regional AQI readings may differ from street-level pollution near highways, industrial corridors, or winter biomass burning. Cross-check local government air-quality alerts during severe smog events.',
  },
] as const;

export function SafetyGuidanceSection({
  guidance,
  compact,
  onGoToOverview,
}: SafetyGuidanceSectionProps) {
  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-bold tracking-tight text-[#0F2426]">
          Safety Guidance &amp; Health Boundaries
        </h1>
        <p className="text-sm text-[#42585A] max-w-3xl leading-relaxed">
          Responsible pollution safety practices for families and communities during severe winter smog, clearly distinguishing general environmental guidance from medical care.
        </p>
      </div>

      {guidance ? (
        <section aria-labelledby="tailored-safety-heading" className="space-y-3">
          <div className="border-b border-[#DCE5E3] pb-2">
            <h2 id="tailored-safety-heading" className="text-lg font-bold text-[#0F2426]">
              Personalized Safety Advisories
            </h2>
            <p className="text-xs text-[#42585A] mt-0.5">
              Generated for your stated location, AQI level ({guidance.effectiveAqi.classification.label}), and household concerns.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {guidance.plan.safety_notes.map((note) => {
              const urgencyInfo = SAFETY_URGENCY_LABELS[note.urgency];
              return (
                <article
                  key={note.id}
                  className={`bg-white border border-[#DCE5E3] rounded-xl ${
                    compact ? 'p-4 space-y-2.5' : 'p-5 space-y-3'
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#42585A]">
                    <span className={`font-semibold ${urgencyInfo.textClass}`}>
                      {urgencyInfo.label}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Audience: {note.audience}</span>
                  </div>
                  <h3 className="text-base font-bold text-[#0F2426]">{note.title}</h3>
                  <p className="text-sm text-[#233B3E] leading-relaxed">{note.guidance}</p>
                </article>
              );
            })}
          </div>
        </section>
      ) : (
        <section className="bg-white border border-[#DCE5E3] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-[#0F2426]">
              Want location- and household-specific safety notes?
            </h2>
            <p className="text-sm text-[#42585A]">
              Essential safety foundations are always available below. Generate a plan on Overview for guidance tailored to your AQI and household.
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToOverview}
            className="inline-flex items-center justify-center min-h-[40px] px-4 py-2 text-sm font-medium text-white bg-[#0F766E] hover:bg-[#0D5C63] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            Configure Profile
          </button>
        </section>
      )}

      <section
        aria-labelledby="evergreen-safety-heading"
        className="bg-white border border-[#DCE5E3] rounded-xl overflow-hidden"
      >
        <div className={`${compact ? 'p-4' : 'p-6'} border-b border-[#E4ECEA]`}>
          <h2 id="evergreen-safety-heading" className="text-lg font-bold text-[#0F2426]">
            Core Pollution Safety &amp; Medical Disclaimer
          </h2>
        </div>
        <div className="divide-y divide-[#E4ECEA]">
          {EVERGREEN_SAFETY_FOUNDATIONS.map((item) => (
            <div key={item.title} className={compact ? 'p-4 space-y-1' : 'p-5 space-y-1.5'}>
              <h3 className="text-sm font-bold text-[#0F2426]">{item.title}</h3>
              <p className="text-sm text-[#42585A] leading-relaxed">{item.detail}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
