interface LoadingSkeletonProps {
  message?: string;
}

export function LoadingSkeleton({
  message = 'Preparing personalized air-quality guidance...',
}: LoadingSkeletonProps) {
  return (
    <section
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="bg-white border border-[#DCE5E3] rounded-xl p-6 space-y-5"
    >
      <div className="space-y-2">
        <p className="text-sm font-medium text-[#0F766E]">{message}</p>
        <p className="text-xs text-[#42585A]">
          Evaluating outdoor AQI conditions, commute exposure, indoor resources, and winter smog safety rules.
        </p>
      </div>

      <div className="space-y-4" aria-hidden="true">
        <div className="h-5 w-1/3 rounded bg-[#E6EFECE6]" />
        <div className="h-4 w-5/6 rounded bg-[#EEF4F2]" />
        <div className="h-4 w-2/3 rounded bg-[#EEF4F2]" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2" aria-hidden="true">
        {[1, 2, 3, 4].map((slot) => (
          <div
            key={slot}
            className="border border-[#E4ECEA] rounded-lg p-4 space-y-3 bg-[#FAFDFC]"
          >
            <div className="h-4 w-1/2 rounded bg-[#E6EFECE6]" />
            <div className="h-3 w-full rounded bg-[#EEF4F2]" />
            <div className="h-3 w-4/5 rounded bg-[#EEF4F2]" />
          </div>
        ))}
      </div>
    </section>
  );
}
