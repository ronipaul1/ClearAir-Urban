import { memo, useEffect, useRef } from 'react';
import {
  Activity,
  CalendarClock,
  Home,
  LayoutDashboard,
  Leaf,
  Scale,
  ShieldAlert,
  SlidersHorizontal,
  Users,
  X,
} from 'lucide-react';
import type { DashboardSection } from '../../shared/types.ts';
import { DASHBOARD_NAV_ITEMS } from '../constants/options.ts';

interface SidebarNavProps {
  activeSection: DashboardSection;
  onSelectSection: (section: DashboardSection) => void;
  hasPlan: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const SECTION_ICONS: Record<DashboardSection, typeof LayoutDashboard> = {
  overview: LayoutDashboard,
  'air-quality': Activity,
  'daily-plan': CalendarClock,
  'indoor-air': Home,
  sustainability: Leaf,
  impact: Scale,
  community: Users,
  safety: ShieldAlert,
  preferences: SlidersHorizontal,
};

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function handleDrawerKeyDown(
  event: KeyboardEvent,
  drawerEl: HTMLElement | null,
  onClose: () => void,
): void {
  if (event.key === 'Escape') {
    event.preventDefault();
    onClose();
    return;
  }

  if (event.key !== 'Tab' || !drawerEl) return;
  const focusables = Array.from(
    drawerEl.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
  );
  if (focusables.length === 0) return;

  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  if (!first || !last) return;

  if (
    event.shiftKey &&
    typeof document !== 'undefined' &&
    document.activeElement === first
  ) {
    event.preventDefault();
    last.focus();
  } else if (
    !event.shiftKey &&
    typeof document !== 'undefined' &&
    document.activeElement === last
  ) {
    event.preventDefault();
    first.focus();
  }
}

export function handleSidebarSelect(
  section: DashboardSection,
  onSelectSection: (section: DashboardSection) => void,
  onCloseMobile: () => void,
): void {
  onSelectSection(section);
  onCloseMobile();
}

export const SidebarNav = memo(function SidebarNav({
  activeSection,
  onSelectSection,
  hasPlan,
  mobileOpen,
  onCloseMobile,
}: SidebarNavProps) {
  const drawerRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!mobileOpen) return;

    previousFocusRef.current =
      typeof document !== 'undefined' && document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    closeButtonRef.current?.focus();

    const onKey = (event: KeyboardEvent) => {
      handleDrawerKeyDown(event, drawerRef.current, onCloseMobile);
    };

    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      if (previousFocusRef.current && previousFocusRef.current.isConnected) {
        previousFocusRef.current.focus();
      }
    };
  }, [mobileOpen, onCloseMobile]);

  const handleSelect = (section: DashboardSection) => {
    handleSidebarSelect(section, onSelectSection, onCloseMobile);
  };

  const renderNavContent = (isMobileDialog: boolean) => (
    <div className="flex flex-col h-full bg-white border-r border-[#DCE5E3]">
      <div className="px-6 h-16 flex items-center justify-between border-b border-[#E4ECEA] shrink-0">
        <a
          href="#main-content"
          onClick={(event) => {
            event.preventDefault();
            handleSelect('overview');
          }}
          className="text-lg font-bold tracking-tight text-[#0F2426] whitespace-nowrap shrink-0"
        >
          ClearAir Urban
        </a>
        {isMobileDialog && (
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="lg:hidden inline-flex items-center justify-center min-w-[44px] min-h-[44px] -mr-2 text-[#42585A] hover:text-[#0F2426] rounded-lg"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        )}
      </div>

      <nav aria-label="Primary dashboard sections" className="flex-1 overflow-y-auto px-3 py-4">
        <ul className="space-y-1">
          {DASHBOARD_NAV_ITEMS.map((item) => {
            const Icon = SECTION_ICONS[item.id];
            const isActive = activeSection === item.id;
            const requiresPlanHint =
              !hasPlan &&
              item.id !== 'overview' &&
              item.id !== 'air-quality' &&
              item.id !== 'impact' &&
              item.id !== 'community' &&
              item.id !== 'safety' &&
              item.id !== 'preferences';

            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full flex items-center justify-between gap-3 px-3 min-h-[42px] rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-[#E6F4F1] text-[#0B5550]'
                      : 'text-[#334E52] hover:bg-[#F3F8F7] hover:text-[#0F2426]'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-[#0F766E]' : 'text-[#42585A]'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {requiresPlanHint && (
                    <span className="text-xs font-normal text-[#42585A]">Pending</span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="px-5 py-4 border-t border-[#E4ECEA] text-xs text-[#42585A] leading-relaxed">
        <p className="font-medium text-[#0F2426]">Guidance notice</p>
        <p className="mt-1">
          Environmental decision support only. Not a substitute for official air alerts or medical advice.
        </p>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {renderNavContent(false)}
      </aside>

      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex"
          role="dialog"
          aria-modal="true"
          aria-label="Dashboard navigation"
        >
          <div
            className="fixed inset-0 bg-[#0F2426]/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div ref={drawerRef} className="relative z-10 w-72 max-w-[85vw] h-full">
            {renderNavContent(true)}
          </div>
        </div>
      )}
    </>
  );
});
