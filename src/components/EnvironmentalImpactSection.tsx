import type { AirQualityLookupResult, GuidanceApiResponse } from '../../shared/types.ts';
import { classifyUsAqi } from '../../shared/validation.ts';
import { ImpactCalculator } from './ImpactCalculator.tsx';
import { SectionEmptyPrompt } from './SectionEmptyPrompt.tsx';

interface EnvironmentalImpactSectionProps {
  guidance: GuidanceApiResponse | null;
  airQuality: AirQualityLookupResult | null;
  manualAqi: number | null | undefined;
  compact: boolean;
  onGoToOverview: () => void;
}

export function EnvironmentalImpactSection({
  guidance,
  airQuality,
  manualAqi,
  compact,
  onGoToOverview,
}: EnvironmentalImpactSectionProps) {
  const effectiveAqiValue =
    guidance?.effectiveAqi.value ??
    (typeof manualAqi === 'number' && Number.isFinite(manualAqi)
      ? manualAqi
      : airQuality?.status === 'available' && airQuality.usAqi !== null
        ? Math.round(airQuality.usAqi)
        : null);

  const outdoorAirSafe =
    effectiveAqiValue === null
      ? true
      : classifyUsAqi(effectiveAqiValue).outdoorExerciseSafe;

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-bold tracking-tight text-[#0F2426]">
          Environmental Impact &amp; Commute Estimator
        </h1>
        <p className="text-sm text-[#42585A] max-w-3xl leading-relaxed">
          Compare transport alternatives with documented reference emission factors and review mechanism-based explanations of how household routines affect urban air quality.
        </p>
      </div>

      <ImpactCalculator outdoorAirSafe={outdoorAirSafe} compact={compact} />

      {guidance ? (
        <section aria-labelledby="ai-impact-explanations-heading" className="space-y-4">
          <div className="border-b border-[#DCE5E3] pb-2">
            <h2 id="ai-impact-explanations-heading" className="text-lg font-bold text-[#0F2426]">
              Personalized Environmental Impact Explanations
            </h2>
            <p className="text-xs text-[#42585A] mt-0.5">
              Mechanism-based explanations tailored to your location and routine—without fabricated local AQI or health statistics.
            </p>
          </div>

          <div className="space-y-4">
            {guidance.plan.environmental_impact.map((item) => (
              <article
                key={item.id}
                className={`bg-white border border-[#DCE5E3] rounded-xl ${
                  compact ? 'p-4 space-y-3' : 'p-6 space-y-4'
                }`}
              >
                <h3 className="text-base font-bold text-[#0F2426]">{item.title}</h3>
                <p className="text-sm text-[#233B3E] leading-relaxed">{item.why_it_matters}</p>

                <dl className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-[#E4ECEA] text-sm">
                  <div className="space-y-1">
                    <dt className="text-xs font-semibold text-[#0F766E]">
                      Emission reduction mechanism
                    </dt>
                    <dd className="text-[#334E52] leading-relaxed">{item.emission_mechanism}</dd>
                  </div>
                  <div className="space-y-1">
                    <dt className="text-xs font-semibold text-[#0369A1]">
                      Exposure reduction benefit
                    </dt>
                    <dd className="text-[#334E52] leading-relaxed">{item.exposure_benefit}</dd>
                  </div>
                  <div className="space-y-1">
                    <dt className="text-xs font-semibold text-[#334E52]">
                      Resource savings context
                    </dt>
                    <dd className="text-[#42585A] leading-relaxed">{item.resource_savings}</dd>
                  </div>
                  <div className="space-y-1">
                    <dt className="text-xs font-semibold text-[#334E52]">
                      Practical comparison of alternatives
                    </dt>
                    <dd className="text-[#42585A] leading-relaxed">
                      {item.alternative_comparison}
                    </dd>
                  </div>
                </dl>
              </article>
            ))}
          </div>
        </section>
      ) : (
        <SectionEmptyPrompt
          title="Generate personalized environmental impact explanations"
          description="Use the commute estimator above immediately, or submit your profile on Overview to generate tailored impact breakdowns for your daily routine."
          onGoToOverview={onGoToOverview}
        />
      )}

      <section
        aria-labelledby="methodology-transparency-heading"
        className="bg-[#FAFDFC] border border-[#DCE5E3] rounded-xl p-5 space-y-2 text-xs text-[#42585A] leading-relaxed"
      >
        <h2 id="methodology-transparency-heading" className="text-sm font-bold text-[#0F2426]">
          Transparency on estimates vs. measurements
        </h2>
        <p>
          The commute estimator uses documented UK DESNZ/DEFRA 2024 average passenger-transport emission factors solely for illustrative CO2e comparisons. Personalized AI explanations describe real physical mechanisms without inventing local AQI drop percentages or unsupported health statistics.
        </p>
      </section>
    </div>
  );
}
