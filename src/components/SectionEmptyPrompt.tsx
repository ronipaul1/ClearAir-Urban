import { ArrowRight } from 'lucide-react';

interface SectionEmptyPromptProps {
  title: string;
  description: string;
  onGoToOverview: () => void;
}

export function SectionEmptyPrompt({
  title,
  description,
  onGoToOverview,
}: SectionEmptyPromptProps) {
  return (
    <section className="bg-white border border-[#DCE5E3] rounded-xl p-6 sm:p-8 space-y-4">
      <div className="max-w-2xl space-y-2">
        <h2 className="text-lg font-bold text-[#0F2426]">{title}</h2>
        <p className="text-sm text-[#42585A] leading-relaxed">{description}</p>
      </div>
      <div>
        <button
          type="button"
          onClick={onGoToOverview}
          className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 text-sm font-medium text-white bg-[#0F766E] hover:bg-[#0D5C63] rounded-lg transition-colors whitespace-nowrap"
        >
          <span>Go to Overview &amp; Generate Plan</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
