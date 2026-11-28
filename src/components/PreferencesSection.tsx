import type { UserPreferences } from '../../shared/types.ts';

interface PreferencesSectionProps {
  preferences: UserPreferences;
  hasPlan: boolean;
  onUpdatePreferences: (partial: Partial<UserPreferences>) => void;
  onResetPreferences: () => void;
  onClearPlan: () => void;
  onResetAll: () => void;
}

export function PreferencesSection({
  preferences,
  hasPlan,
  onUpdatePreferences,
  onResetPreferences,
  onClearPlan,
  onResetAll,
}: PreferencesSectionProps) {
  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-bold tracking-tight text-[#0F2426]">
          User Preferences &amp; Privacy
        </h1>
        <p className="text-sm text-[#42585A] max-w-3xl leading-relaxed">
          Customize display comfort for this browser. ClearAir Urban stores only non-sensitive display settings locally and never saves personal health records.
        </p>
      </div>

      <section
        aria-labelledby="display-prefs-heading"
        className="bg-white border border-[#DCE5E3] rounded-xl overflow-hidden"
      >
        <div className="p-6 border-b border-[#E4ECEA]">
          <h2 id="display-prefs-heading" className="text-lg font-bold text-[#0F2426]">
            Display &amp; Accessibility Settings
          </h2>
        </div>

        <div className="divide-y divide-[#E4ECEA]">
          <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-sm font-semibold text-[#0F2426]">Layout density</p>
              <p className="text-xs text-[#42585A]">
                Choose comfortable spacing for relaxed reading or compact spacing to view more cards at once.
              </p>
            </div>
            <div
              role="group"
              aria-label="Layout density"
              className="inline-flex items-center gap-1 p-1 bg-[#EBF2F0] rounded-lg self-start sm:self-auto"
            >
              {(['comfortable', 'compact'] as const).map((mode) => {
                const active = preferences.density === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onUpdatePreferences({ density: mode })}
                    aria-pressed={active}
                    className={`min-h-[36px] px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors capitalize whitespace-nowrap ${
                      active ? 'bg-white text-[#0F2426] shadow-xs' : 'text-[#42585A] hover:text-[#0F2426]'
                    }`}
                  >
                    {mode}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-5 flex items-start justify-between gap-4">
            <div className="space-y-1">
              <label htmlFor="reduced-motion-toggle" className="text-sm font-semibold text-[#0F2426] cursor-pointer">
                Reduce interface motion
              </label>
              <p className="text-xs text-[#42585A]">
                Disables UI transitions and loading spinners in addition to respecting your operating system&apos;s reduced-motion setting.
              </p>
            </div>
            <input
              id="reduced-motion-toggle"
              type="checkbox"
              checked={preferences.reducedMotion}
              onChange={(event) =>
                onUpdatePreferences({ reducedMotion: event.target.checked })
              }
              className="mt-1 h-5 w-5 accent-[#0F766E] shrink-0 cursor-pointer"
            />
          </div>

          <div className="p-5 flex items-start justify-between gap-4">
            <div className="space-y-1">
              <label htmlFor="regional-scale-toggle" className="text-sm font-semibold text-[#0F2426] cursor-pointer">
                Show Regional AQI Scale Reference table
              </label>
              <p className="text-xs text-[#42585A]">
                Displays the US EPA, European EAQI, India NAQI, and China AQI comparison table inside the Air Quality section.
              </p>
            </div>
            <input
              id="regional-scale-toggle"
              type="checkbox"
              checked={preferences.showRegionalScaleGuide}
              onChange={(event) =>
                onUpdatePreferences({ showRegionalScaleGuide: event.target.checked })
              }
              className="mt-1 h-5 w-5 accent-[#0F766E] shrink-0 cursor-pointer"
            />
          </div>
        </div>
      </section>

      <section
        aria-labelledby="session-controls-heading"
        className="bg-white border border-[#DCE5E3] rounded-xl overflow-hidden"
      >
        <div className="p-6 border-b border-[#E4ECEA]">
          <h2 id="session-controls-heading" className="text-lg font-bold text-[#0F2426]">
            Session &amp; Data Controls
          </h2>
          <p className="mt-1 text-sm text-[#42585A]">
            Profile details and generated plans live only in your active browser session memory and are cleared when you reset or close the tab.
          </p>
        </div>

        <div className="p-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onResetPreferences}
            className="inline-flex items-center justify-center min-h-[40px] px-4 py-2 text-sm font-medium text-[#0F2426] bg-white hover:bg-[#F3F8F7] border border-[#C8D6D4] rounded-lg transition-colors whitespace-nowrap"
          >
            Restore Default Settings
          </button>

          <button
            type="button"
            onClick={onClearPlan}
            disabled={!hasPlan}
            className="inline-flex items-center justify-center min-h-[40px] px-4 py-2 text-sm font-medium text-[#0F2426] bg-white hover:bg-[#F3F8F7] disabled:opacity-50 disabled:cursor-not-allowed border border-[#C8D6D4] rounded-lg transition-colors whitespace-nowrap"
          >
            Clear Current Plan
          </button>

          <button
            type="button"
            onClick={onResetAll}
            className="inline-flex items-center justify-center min-h-[40px] px-4 py-2 text-sm font-medium text-[#991B1B] bg-[#FEF2F2] hover:bg-[#FEE2E2] border border-[#FECACA] rounded-lg transition-colors whitespace-nowrap"
          >
            Reset Profile &amp; Plan
          </button>
        </div>
      </section>
    </div>
  );
}
