import type { GuidanceApiResponse } from '../../shared/types.ts';
import { RecommendationCard } from './RecommendationCard.tsx';
import { SectionEmptyPrompt } from './SectionEmptyPrompt.tsx';

interface SustainabilitySectionProps {
  guidance: GuidanceApiResponse | null;
  compact: boolean;
  onGoToOverview: () => void;
}

export function SustainabilitySection({
  guidance,
  compact,
  onGoToOverview,
}: SustainabilitySectionProps) {
  if (!guidance) {
    return (
      <div className="space-y-6">
        <div className="space-y-1.5">
          <h1 className="text-2xl font-bold tracking-tight text-[#0F2426]">
            Sustainable Mobility &amp; Lifestyle Alternatives
          </h1>
          <p className="text-sm text-[#42585A]">
            Lower-emission commuting, trip consolidation, and household choices balanced carefully against outdoor air-pollution safety.
          </p>
        </div>
        <SectionEmptyPrompt
          title="No sustainable alternatives generated yet"
          description="Share your commute method and optional sustainability goals on the Overview page to receive personalized, health-safe low-emission options."
          onGoToOverview={onGoToOverview}
        />
      </div>
    );
  }

  const outdoorSafe = guidance.effectiveAqi.classification.outdoorExerciseSafe;

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-bold tracking-tight text-[#0F2426]">
          Sustainable Mobility &amp; Lifestyle Alternatives
        </h1>
        <p className="text-sm text-[#42585A] max-w-3xl leading-relaxed">
          Practical ways to lower local urban emissions while keeping respiratory health and smog exposure reduction as the highest priority.
        </p>
      </div>

      <section
        aria-labelledby="safety-first-mobility-heading"
        className="bg-[#EEF7F5] border border-[#BFE3DC] rounded-xl p-5 space-y-1"
      >
        <h2 id="safety-first-mobility-heading" className="text-sm font-bold text-[#0B5550]">
          Safety-first sustainability principle
        </h2>
        <p className="text-sm text-[#233B3E] leading-relaxed">
          {outdoorSafe
            ? 'Current air quality allows walking or cycling on lower-traffic streets where available, alongside transit and household energy savings.'
            : 'Because outdoor air quality is elevated or unverified, health protection takes precedence over open-air walking or cycling. Focus on enclosed public transit, shared carpools, trip batching, remote coordination, and cleaner indoor energy use.'}
        </p>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {guidance.plan.sustainable_alternatives.map((item) => (
          <RecommendationCard key={item.id} item={item} compact={compact} />
        ))}
      </div>
    </div>
  );
}
