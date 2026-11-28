import { memo } from 'react';
import { Menu, RefreshCw } from 'lucide-react';
import type { DashboardSection } from '../../shared/types.ts';
import { DASHBOARD_NAV_ITEMS } from '../constants/options.ts';

interface HeaderBarProps {
  activeSection: DashboardSection;
  hasPlan: boolean;
  isGenerating: boolean;
  mobileNavOpen: boolean;
  onOpenMobileNav: () => void;
  onPrimaryAction: () => void;
}

export const HeaderBar = memo(function HeaderBar({
  activeSection,
  hasPlan,
  isGenerating,
  mobileNavOpen,
  onOpenMobileNav,
  onPrimaryAction,
}: HeaderBarProps) {
  const current =
    DASHBOARD_NAV_ITEMS.find((item) => item.id === activeSection) ?? DASHBOARD_NAV_ITEMS[0] ?? {
      id: 'overview' as const,
      label: 'Overview',
      shortTitle: 'Overview',
      description: 'Overview',
    };

  return (
    <header className="sticky top-0 z-30 h-14 lg:h-16 bg-white/95 backdrop-blur-xs border-b border-[#DCE5E3] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileNav}
          aria-label="Open navigation menu"
          aria-expanded={mobileNavOpen}
          className="lg:hidden inline-flex items-center justify-center min-w-[44px] min-h-[44px] -ml-2 text-[#0F2426] hover:bg-[#F3F8F7] rounded-lg shrink-0"
        >
          <Menu className="w-5 h-5" aria-hidden="true" />
        </button>

        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="lg:hidden font-bold text-[#0F2426] whitespace-nowrap shrink-0">
            ClearAir Urban
          </span>
          <span className="hidden lg:inline text-[#42585A] whitespace-nowrap shrink-0">
            ClearAir Urban
          </span>
          <span className="text-[#556B6E]" aria-hidden="true">
            /
          </span>
          <span className="font-semibold text-[#0F2426] truncate">{current.shortTitle}</span>
        </div>
      </div>

      <div className="shrink-0">
        <button
          type="button"
          onClick={onPrimaryAction}
          disabled={isGenerating}
          className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#0F766E] hover:bg-[#0D5C63] disabled:opacity-60 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          {isGenerating && <RefreshCw className="w-4 h-4 animate-spin" aria-hidden="true" />}
          <span>
            {isGenerating
              ? 'Generating...'
              : hasPlan && activeSection !== 'overview'
                ? 'Refresh Plan'
                : 'Configure Plan'}
          </span>
        </button>
      </div>
    </header>
  );
});
