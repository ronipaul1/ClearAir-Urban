import { memo, useMemo, useState } from 'react';
import { Check, Copy, Printer } from 'lucide-react';
import type { AirQualityLookupResult, GuidanceApiResponse } from '../../shared/types.ts';
import { classifyUsAqi } from '../../shared/validation.ts';

interface CommunityAwarenessSectionProps {
  city: string;
  airQuality: AirQualityLookupResult | null;
  manualAqi: number | null | undefined;
  guidance: GuidanceApiResponse | null;
  compact: boolean;
}

interface ChecklistItem {
  id: string;
  group: 'family' | 'community';
  title: string;
  detail: string;
}

const AWARENESS_CHECKLIST: readonly ChecklistItem[] = [
  {
    id: 'fam-clean-room',
    group: 'family',
    title: 'Designate one clean-air room at home',
    detail:
      'Keep one bedroom or living room sealed during severe winter smog, using a HEPA purifier or damp-wiped surfaces to keep fine dust down.',
  },
  {
    id: 'fam-mask-fit',
    group: 'family',
    title: 'Prepare properly fitting N95 / KN95 / FFP2 masks',
    detail:
      'Check mask seals for adults and older children before high-smog days; note that standard cloth or loose surgical masks do not reliably filter PM2.5.',
  },
  {
    id: 'fam-vulnerable-plan',
    group: 'family',
    title: 'Review clinician action plans for vulnerable family members',
    detail:
      'Keep prescribed asthma or cardiopulmonary medications accessible and agree on clear symptom triggers for contacting a doctor.',
  },
  {
    id: 'fam-no-indoor-smoke',
    group: 'family',
    title: 'Eliminate avoidable indoor combustion sources',
    detail:
      'Avoid incense, candles, indoor smoking, and unvented heaters during smog episodes; run kitchen range hoods whenever cooking.',
  },
  {
    id: 'com-school-idling',
    group: 'community',
    title: 'Encourage engine-off school drop-off zones',
    detail:
      'Turning off idling engines outside school gates lowers concentrated tailpipe NO2 and PM2.5 right where children wait and breathe.',
  },
  {
    id: 'com-carpool',
    group: 'community',
    title: 'Coordinate neighborhood or parent carpools',
    detail:
      'Sharing enclosed rides on high-smog mornings cuts cold-start vehicle trips while keeping riders sheltered from street-level haze.',
  },
  {
    id: 'com-no-burning',
    group: 'community',
    title: 'Discourage open leaf, trash, and biomass burning',
    detail:
      'Open burning during calm winter temperature inversions sharply spikes neighborhood PM2.5; report illegal waste burning to local municipal services.',
  },
  {
    id: 'com-neighbor-checkin',
    group: 'community',
    title: 'Check in on older or isolated neighbors during smog alerts',
    detail:
      'Share verified local air-quality advisories and offer help with outdoor errands so older adults can stay indoors during Unhealthy or Hazardous AQI.',
  },
] as const;

export const CommunityAwarenessSection = memo(function CommunityAwarenessSection({
  city,
  airQuality,
  manualAqi,
  guidance,
  compact,
}: CommunityAwarenessSectionProps) {
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle');

  const toggleItem = (id: string) => {
    setCheckedItems((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const completedCount = useMemo(
    () => AWARENESS_CHECKLIST.filter((item) => checkedItems[item.id]).length,
    [checkedItems],
  );

  const shareableSummary = useMemo(() => {
    const locationLabel = city.trim() || 'Local Urban Area';
    const effectiveValue =
      typeof manualAqi === 'number' && Number.isFinite(manualAqi)
        ? manualAqi
        : airQuality?.status === 'available' && airQuality.usAqi !== null
          ? Math.round(airQuality.usAqi)
          : null;

    const classification = classifyUsAqi(effectiveValue);
    const aqiLine =
      effectiveValue !== null
        ? `Current reference AQI: US AQI ${effectiveValue} (${classification.label}) — ${
            typeof manualAqi === 'number'
              ? 'manual entry'
              : airQuality?.status === 'available'
                ? `${airQuality.source}, model-derived estimate observed ${airQuality.observedAt}`
                : 'reference'
          }`
        : 'Current reference AQI: Live data unavailable — check official local air-quality monitors before outdoor activity or window ventilation.';

    const topActions = guidance
      ? [
          ...guidance.plan.morning_actions.slice(0, 1),
          ...guidance.plan.indoor_air_quality.slice(0, 1),
          ...guidance.plan.sustainable_alternatives.slice(0, 1),
        ].map((item) => `- ${item.title}: ${item.action}`)
      : [
          '- Check local official AQI before opening windows or exercising outdoors.',
          '- Reduce indoor smoke and dust; use kitchen exhaust fans when cooking.',
          '- Coordinate shared enclosed commutes or consolidate trips to cut winter cold-start emissions.',
          '- Avoid open leaf or waste burning during winter inversions.',
        ];

    return [
      `ClearAir Urban — Family & Community Winter Smog Advisory (${locationLabel})`,
      aqiLine,
      '',
      'Priority Household & Community Steps:',
      ...topActions,
      '',
      'Safety Reminder: General environmental guidance only; not a substitute for official air alerts or professional medical care. Seek prompt medical attention for shortness of breath, wheezing, or chest tightness.',
    ].join('\n');
  }, [city, airQuality, manualAqi, guidance]);

  const handleCopySummary = async () => {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
      setCopyStatus('failed');
      return;
    }
    try {
      await navigator.clipboard.writeText(shareableSummary);
      setCopyStatus('copied');
      window.setTimeout(() => setCopyStatus('idle'), 3000);
    } catch {
      setCopyStatus('failed');
    }
  };

  const handlePrint = () => {
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    }
  };

  const familyItems = AWARENESS_CHECKLIST.filter((i) => i.group === 'family');
  const communityItems = AWARENESS_CHECKLIST.filter((i) => i.group === 'community');

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-bold tracking-tight text-[#0F2426]">
          Family &amp; Community Smog Awareness
        </h1>
        <p className="text-sm text-[#42585A] max-w-3xl leading-relaxed">
          Practical, privacy-safe checklists for households, schools, and neighborhoods during winter smog episodes, plus a copyable summary you can share with family or local groups.{' '}
          <span className="font-mono tabular-nums font-medium text-[#0F2426]">
            {completedCount}/{AWARENESS_CHECKLIST.length} prepared
          </span>
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section
          aria-labelledby="family-readiness-heading"
          className="bg-white border border-[#DCE5E3] rounded-xl overflow-hidden"
        >
          <div className={`${compact ? 'p-4' : 'p-5'} border-b border-[#E4ECEA]`}>
            <h2 id="family-readiness-heading" className="text-base font-bold text-[#0F2426]">
              Family Pollution-Safety Checklist
            </h2>
            <p className="mt-0.5 text-xs text-[#42585A]">
              Core household readiness steps before and during severe winter smog.
            </p>
          </div>
          <ul className="divide-y divide-[#E4ECEA]">
            {familyItems.map((item) => {
              const checked = Boolean(checkedItems[item.id]);
              return (
                <li key={item.id} className={compact ? 'p-3.5' : 'p-4'}>
                  <div className="flex items-start gap-3">
                    <input
                      id={`community-check-${item.id}`}
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleItem(item.id)}
                      className="mt-1 h-4 w-4 accent-[#0F766E] shrink-0 cursor-pointer"
                    />
                    <label
                      htmlFor={`community-check-${item.id}`}
                      className="block cursor-pointer space-y-0.5"
                    >
                      <span
                        className={`block text-sm font-semibold ${
                          checked ? 'line-through text-[#556B6E]' : 'text-[#0F2426]'
                        }`}
                      >
                        {item.title}
                      </span>
                      <span className="block text-xs text-[#42585A] leading-relaxed">
                        {item.detail}
                      </span>
                    </label>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <section
          aria-labelledby="community-action-heading"
          className="bg-white border border-[#DCE5E3] rounded-xl overflow-hidden"
        >
          <div className={`${compact ? 'p-4' : 'p-5'} border-b border-[#E4ECEA]`}>
            <h2 id="community-action-heading" className="text-base font-bold text-[#0F2426]">
              School &amp; Neighborhood Action Checklist
            </h2>
            <p className="mt-0.5 text-xs text-[#42585A]">
              Collective low-emission habits that reduce local street-level pollution peaks.
            </p>
          </div>
          <ul className="divide-y divide-[#E4ECEA]">
            {communityItems.map((item) => {
              const checked = Boolean(checkedItems[item.id]);
              return (
                <li key={item.id} className={compact ? 'p-3.5' : 'p-4'}>
                  <div className="flex items-start gap-3">
                    <input
                      id={`community-check-${item.id}`}
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleItem(item.id)}
                      className="mt-1 h-4 w-4 accent-[#0F766E] shrink-0 cursor-pointer"
                    />
                    <label
                      htmlFor={`community-check-${item.id}`}
                      className="block cursor-pointer space-y-0.5"
                    >
                      <span
                        className={`block text-sm font-semibold ${
                          checked ? 'line-through text-[#556B6E]' : 'text-[#0F2426]'
                        }`}
                      >
                        {item.title}
                      </span>
                      <span className="block text-xs text-[#42585A] leading-relaxed">
                        {item.detail}
                      </span>
                    </label>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      <section
        aria-labelledby="shareable-advisory-heading"
        className="bg-white border border-[#DCE5E3] rounded-xl overflow-hidden"
      >
        <div className={`${compact ? 'p-4' : 'p-6'} border-b border-[#E4ECEA] flex flex-col sm:flex-row sm:items-center justify-between gap-3`}>
          <div className="space-y-1">
            <h2 id="shareable-advisory-heading" className="text-base font-bold text-[#0F2426]">
              Shareable Family &amp; Community Summary
            </h2>
            <p className="text-xs text-[#42585A]">
              Plain-text briefing ready for family chats, school parent groups, or printed fridge reference—no personal data included.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                void handleCopySummary();
              }}
              className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 text-xs font-medium text-white bg-[#0F766E] hover:bg-[#0D5C63] rounded-lg transition-colors whitespace-nowrap"
            >
              {copyStatus === 'copied' ? (
                <Check className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Copy className="w-4 h-4" aria-hidden="true" />
              )}
              <span>{copyStatus === 'copied' ? 'Copied Summary' : 'Copy Summary'}</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 text-xs font-medium text-[#0F2426] bg-white hover:bg-[#F3F8F7] border border-[#C8D6D4] rounded-lg transition-colors whitespace-nowrap"
            >
              <Printer className="w-4 h-4" aria-hidden="true" />
              <span>Print</span>
            </button>
          </div>
        </div>

        <div className={`${compact ? 'p-4' : 'p-6'} space-y-3`}>
          <pre className="p-4 rounded-lg bg-[#FAFDFC] border border-[#E4ECEA] text-xs text-[#233B3E] font-mono whitespace-pre-wrap leading-relaxed overflow-x-auto">
            {shareableSummary}
          </pre>
          <div role="status" aria-live="polite" className="text-xs text-[#42585A] min-h-[1rem]">
            {copyStatus === 'copied' && 'Awareness summary copied to clipboard.'}
            {copyStatus === 'failed' &&
              'Clipboard access is unavailable in this browser. Select and copy the text box above manually.'}
          </div>
        </div>
      </section>
    </div>
  );
});
