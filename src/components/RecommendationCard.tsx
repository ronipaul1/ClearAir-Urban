import { memo } from 'react';
import type { RecommendationItem } from '../../shared/types.ts';
import { PRIORITY_LABELS } from '../constants/options.ts';

interface RecommendationCardProps {
  item: RecommendationItem;
  periodLabel?: string;
  compact?: boolean;
  completed?: boolean;
  onToggleComplete?: (id: string) => void;
}

export const RecommendationCard = memo(function RecommendationCard({
  item,
  periodLabel,
  compact = false,
  completed = false,
  onToggleComplete,
}: RecommendationCardProps) {
  const priorityInfo = PRIORITY_LABELS[item.priority];

  return (
    <article
      className={`bg-white border border-[#DCE5E3] rounded-xl transition-colors ${
        completed ? 'bg-[#FAFDFC]' : ''
      } ${compact ? 'p-4 space-y-3' : 'p-5 space-y-3.5'}`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#42585A]">
            <span className={`font-semibold ${priorityInfo.textClass}`}>
              {priorityInfo.label}
            </span>
            <span aria-hidden="true">·</span>
            <span>{item.category}</span>
            {periodLabel && (
              <>
                <span aria-hidden="true">·</span>
                <span>{periodLabel}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>{item.practicality}</span>
          </div>

          <h3
            className={`text-base font-bold text-[#0F2426] ${
              completed ? 'line-through text-[#5A7477]' : ''
            }`}
          >
            {item.title}
          </h3>
        </div>

        {onToggleComplete && (
          <label className="inline-flex items-center gap-2 min-h-[40px] pl-2 text-xs font-medium text-[#334E52] cursor-pointer shrink-0 select-none">
            <input
              type="checkbox"
              checked={completed}
              onChange={() => onToggleComplete(item.id)}
              aria-label={`Mark "${item.title}" as completed`}
              className="h-4 w-4 accent-[#0F766E]"
            />
            <span className="whitespace-nowrap">{completed ? 'Done' : 'Mark done'}</span>
          </label>
        )}
      </div>

      <p className="text-sm text-[#0F2426] leading-relaxed">{item.action}</p>

      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[#E4ECEA] text-xs leading-relaxed">
        <div>
          <dt className="font-semibold text-[#334E52]">Why it matters</dt>
          <dd className="mt-0.5 text-[#42585A]">{item.reason}</dd>
        </div>
        <div>
          <dt className="font-semibold text-[#334E52]">Expected benefit</dt>
          <dd className="mt-0.5 text-[#42585A]">{item.impact}</dd>
        </div>
      </dl>

      {item.limitations && (
        <div className="pt-2.5 border-t border-[#E4ECEA] text-xs text-[#42585A] leading-relaxed">
          <span className="font-semibold text-[#7C2D12]">Condition / limitation: </span>
          <span>{item.limitations}</span>
        </div>
      )}
    </article>
  );
});
