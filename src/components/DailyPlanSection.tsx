import { useState } from 'react';
import type {
  GuidanceApiResponse,
  RecommendationItem,
  RecommendationPriority,
} from '../../shared/types.ts';
import { RecommendationCard } from './RecommendationCard.tsx';
import { SectionEmptyPrompt } from './SectionEmptyPrompt.tsx';

interface DailyPlanSectionProps {
  guidance: GuidanceApiResponse | null;
  completedActions: Record<string, boolean>;
  compact: boolean;
  onToggleComplete: (id: string) => void;
  onGoToOverview: () => void;
}

type PriorityFilter = 'all' | RecommendationPriority;

const PRIORITY_FILTER_OPTIONS: readonly { value: PriorityFilter; label: string }[] = [
  { value: 'all', label: 'All priorities' },
  { value: 'high', label: 'High priority' },
  { value: 'medium', label: 'Medium priority' },
  { value: 'low', label: 'Standard priority' },
];

export function DailyPlanSection({
  guidance,
  completedActions,
  compact,
  onToggleComplete,
  onGoToOverview,
}: DailyPlanSectionProps) {
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>('all');

  if (!guidance) {
    return (
      <div className="space-y-6">
        <div className="space-y-1.5">
          <h1 className="text-2xl font-bold tracking-tight text-[#0F2426]">
            Daily Action Plan
          </h1>
          <p className="text-sm text-[#42585A]">
            Morning, midday, and evening routines built around urban pollution cycles and winter temperature inversions.
          </p>
        </div>
        <SectionEmptyPrompt
          title="No daily routine generated yet"
          description="Submit your city, commute method, and outdoor habits on the Overview page to generate a morning, midday, and evening action plan."
          onGoToOverview={onGoToOverview}
        />
      </div>
    );
  }

  const periods: { id: string; heading: string; subtitle: string; items: RecommendationItem[] }[] = [
    {
      id: 'morning',
      heading: 'Morning Routine',
      subtitle: 'Address early-morning temperature inversions, school runs, and peak commute pollution.',
      items: guidance.plan.morning_actions,
    },
    {
      id: 'midday',
      heading: 'Midday Routine',
      subtitle: 'Adjust errands, outdoor pauses, and indoor air checks when atmospheric mixing shifts.',
      items: guidance.plan.midday_actions,
    },
    {
      id: 'evening',
      heading: 'Evening Routine',
      subtitle: 'Minimize indoor cooking/heating particles and prepare clean-air sleeping spaces.',
      items: guidance.plan.evening_actions,
    },
  ];

  const allItems = [
    ...guidance.plan.morning_actions,
    ...guidance.plan.midday_actions,
    ...guidance.plan.evening_actions,
  ];
  const completedCount = allItems.filter((item) => completedActions[item.id]).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-2xl font-bold tracking-tight text-[#0F2426]">
            Daily Action Plan
          </h1>
          <p className="text-sm text-[#42585A]">
            Structured morning, midday, and evening routines adapted to your commute and pollution level.{' '}
            <span className="font-mono tabular-nums font-medium text-[#0F2426]">
              {completedCount}/{allItems.length} completed
            </span>
          </p>
        </div>

        <div
          role="group"
          aria-label="Filter daily actions by priority"
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#EBF2F0] rounded-lg self-start md:self-auto"
        >
          {PRIORITY_FILTER_OPTIONS.map((option) => {
            const active = priorityFilter === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setPriorityFilter(option.value)}
                aria-pressed={active}
                className={`min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-[#0F2426] shadow-xs'
                    : 'text-[#42585A] hover:text-[#0F2426]'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      {periods.map((period) => {
        const filtered =
          priorityFilter === 'all'
            ? period.items
            : period.items.filter((item) => item.priority === priorityFilter);

        return (
          <section key={period.id} aria-labelledby={`period-${period.id}`} className="space-y-3">
            <div className="border-b border-[#DCE5E3] pb-2">
              <h2 id={`period-${period.id}`} className="text-lg font-bold text-[#0F2426]">
                {period.heading}
              </h2>
              <p className="text-xs text-[#42585A] mt-0.5">{period.subtitle}</p>
            </div>

            {filtered.length === 0 ? (
              <p className="text-sm text-[#42585A] py-2">
                No {priorityFilter} priority actions in this time window. Select &ldquo;All priorities&rdquo; to view every step.
              </p>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {filtered.map((item) => (
                  <RecommendationCard
                    key={item.id}
                    item={item}
                    periodLabel={period.heading}
                    compact={compact}
                    completed={Boolean(completedActions[item.id])}
                    onToggleComplete={onToggleComplete}
                  />
                ))}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
