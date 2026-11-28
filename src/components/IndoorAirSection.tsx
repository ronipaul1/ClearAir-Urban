import type { GuidanceApiResponse } from '../../shared/types.ts';
import { RecommendationCard } from './RecommendationCard.tsx';
import { SectionEmptyPrompt } from './SectionEmptyPrompt.tsx';

interface IndoorAirSectionProps {
  guidance: GuidanceApiResponse | null;
  compact: boolean;
  onGoToOverview: () => void;
}

export function IndoorAirSection({
  guidance,
  compact,
  onGoToOverview,
}: IndoorAirSectionProps) {
  if (!guidance) {
    return (
      <div className="space-y-6">
        <div className="space-y-1.5">
          <h1 className="text-2xl font-bold tracking-tight text-[#0F2426]">
            Indoor Air-Quality Recommendations
          </h1>
          <p className="text-sm text-[#42585A]">
            Practical source control, wet cleaning, filtration, and AQI-aware ventilation guidance tailored to your home equipment.
          </p>
        </div>
        <SectionEmptyPrompt
          title="No indoor air plan generated yet"
          description="Configure your location and available indoor resources (such as a HEPA filter, kitchen hood, or low-cost options) on the Overview page."
          onGoToOverview={onGoToOverview}
        />
      </div>
    );
  }

  const ventilationSafe = guidance.effectiveAqi.classification.ventilationSafe;
  const effectiveValue = guidance.effectiveAqi.value;

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-bold tracking-tight text-[#0F2426]">
          Indoor Air-Quality Recommendations
        </h1>
        <p className="text-sm text-[#42585A] max-w-3xl leading-relaxed">
          Strategies focused on keeping indoor particulate matter and indoor combustion pollutants low while responding responsibly to outdoor smog levels.
        </p>
      </div>

      <section
        aria-labelledby="ventilation-gate-heading"
        className={`rounded-xl border p-5 space-y-1.5 ${
          ventilationSafe
            ? 'bg-[#F0FDF4] border-[#BBF7D0]'
            : 'bg-[#FFF7ED] border-[#FED7AA]'
        }`}
      >
        <h2
          id="ventilation-gate-heading"
          className={`text-sm font-bold ${
            ventilationSafe ? 'text-[#166534]' : 'text-[#9A3412]'
          }`}
        >
          {ventilationSafe
            ? 'Ventilation condition: Outdoor AQI currently permits brief cross-ventilation'
            : 'Ventilation caution: Avoid opening windows during unverified or elevated outdoor smog'}
        </h2>
        <p className="text-sm text-[#233B3E] leading-relaxed">
          {effectiveValue !== null
            ? `Based on ${guidance.effectiveAqi.source === 'manual' ? 'your manual reading' : 'the live reading'} of US AQI ${effectiveValue} (${guidance.effectiveAqi.classification.label}), ${
                ventilationSafe
                  ? 'brief window ventilation during lower-traffic hours can refresh indoor air while using exhaust fans during cooking.'
                  : 'keep exterior windows and doors closed, run indoor filtration if available, and use mechanical range hoods rather than opening windows to smoggy outside air.'
              }`
            : 'Because no verified outdoor AQI reading is available, check a trusted local monitor before opening windows—especially during cold morning and evening winter inversions.'}
        </p>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {guidance.plan.indoor_air_quality.map((item) => (
          <RecommendationCard key={item.id} item={item} compact={compact} />
        ))}
      </div>
    </div>
  );
}
