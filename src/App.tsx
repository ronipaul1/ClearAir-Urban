import { useCallback, useState } from 'react';
import type { DashboardSection } from '../shared/types.ts';
import { AirQualitySection } from './components/AirQualitySection.tsx';
import { CommunityAwarenessSection } from './components/CommunityAwarenessSection.tsx';
import { DailyPlanSection } from './components/DailyPlanSection.tsx';
import { EnvironmentalImpactSection } from './components/EnvironmentalImpactSection.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { HeaderBar } from './components/HeaderBar.tsx';
import { IndoorAirSection } from './components/IndoorAirSection.tsx';
import { OverviewSection } from './components/OverviewSection.tsx';
import { PreferencesSection } from './components/PreferencesSection.tsx';
import { SafetyGuidanceSection } from './components/SafetyGuidanceSection.tsx';
import { SidebarNav } from './components/SidebarNav.tsx';
import { SustainabilitySection } from './components/SustainabilitySection.tsx';
import { useAirQualityAssistant } from './hooks/useAirQualityAssistant.ts';

function DashboardShell() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const assistant = useAirQualityAssistant();
  const compact = assistant.preferences.density === 'compact';

  const {
    activeSection,
    guidance,
    setActiveSection,
    submitProfile,
    lookupAirQuality,
  } = assistant;

  const handleOpenMobileNav = useCallback(() => {
    setMobileNavOpen(true);
  }, []);

  const handleCloseMobileNav = useCallback(() => {
    setMobileNavOpen(false);
  }, []);

  const handleSelectSection = useCallback(
    (section: DashboardSection) => {
      setActiveSection(section);
      if (typeof document !== 'undefined') {
        const main = document.getElementById('main-content');
        if (main instanceof HTMLElement) {
          main.focus({ preventScroll: true });
        }
      }
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0 });
      }
    },
    [setActiveSection],
  );

  const handleHeaderPrimaryAction = useCallback(() => {
    if (guidance && activeSection !== 'overview') {
      void submitProfile(true);
    } else {
      setActiveSection('overview');
      if (typeof document !== 'undefined') {
        const cityInput = document.getElementById('city-input');
        if (cityInput instanceof HTMLElement) {
          cityInput.focus();
        }
      }
    }
  }, [guidance, activeSection, submitProfile, setActiveSection]);

  const handleGoToOverview = useCallback(() => {
    handleSelectSection('overview');
  }, [handleSelectSection]);

  const handleLookupAqi = useCallback(
    (overrideCity?: string) => {
      void lookupAirQuality(overrideCity);
    },
    [lookupAirQuality],
  );

  const handleSubmit = useCallback(
    (forceRefresh?: boolean) => {
      void submitProfile(Boolean(forceRefresh));
    },
    [submitProfile],
  );

  return (
    <div
      className={`min-h-screen bg-[#F6F9F8] text-[#0F2426] flex ${
        assistant.preferences.reducedMotion ? 'reduced-motion' : ''
      }`}
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#0F766E] focus:text-white focus:rounded-lg focus:text-sm focus:font-medium"
      >
        Skip to main content
      </a>

      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {assistant.statusAnnouncement}
      </div>

      <SidebarNav
        activeSection={activeSection}
        onSelectSection={handleSelectSection}
        hasPlan={Boolean(guidance)}
        mobileOpen={mobileNavOpen}
        onCloseMobile={handleCloseMobileNav}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <HeaderBar
          activeSection={activeSection}
          hasPlan={Boolean(guidance)}
          isGenerating={assistant.isGenerating}
          mobileNavOpen={mobileNavOpen}
          onOpenMobileNav={handleOpenMobileNav}
          onPrimaryAction={handleHeaderPrimaryAction}
        />

        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 focus:outline-none"
        >
          {activeSection === 'overview' && (
            <OverviewSection
              profile={assistant.profile}
              manualAqiText={assistant.manualAqiText}
              fieldErrors={assistant.fieldErrors}
              liveAirQuality={assistant.liveAirQuality}
              isLookingUpAqi={assistant.isLookingUpAqi}
              aqiLookupError={assistant.aqiLookupError}
              guidance={guidance}
              isGenerating={assistant.isGenerating}
              generationError={assistant.generationError}
              compact={compact}
              onUpdateField={assistant.updateProfileField}
              onUpdateManualAqi={assistant.updateManualAqiText}
              onToggleIndoorResource={assistant.toggleIndoorResource}
              onToggleSustainabilityGoal={assistant.toggleSustainabilityGoal}
              onLookupAqi={handleLookupAqi}
              onSubmit={handleSubmit}
              onReset={assistant.resetAll}
              onNavigate={handleSelectSection}
            />
          )}

          {activeSection === 'air-quality' && (
            <AirQualitySection
              airQuality={assistant.liveAirQuality}
              manualAqi={assistant.profile.manualAqi}
              isLookingUp={assistant.isLookingUpAqi}
              lookupError={assistant.aqiLookupError}
              guidance={guidance}
              showRegionalScaleGuide={assistant.preferences.showRegionalScaleGuide}
              compact={compact}
              onGoToOverview={handleGoToOverview}
            />
          )}

          {activeSection === 'daily-plan' && (
            <DailyPlanSection
              guidance={guidance}
              completedActions={assistant.completedActions}
              compact={compact}
              onToggleComplete={assistant.toggleActionComplete}
              onGoToOverview={handleGoToOverview}
            />
          )}

          {activeSection === 'indoor-air' && (
            <IndoorAirSection
              guidance={guidance}
              compact={compact}
              onGoToOverview={handleGoToOverview}
            />
          )}

          {activeSection === 'sustainability' && (
            <SustainabilitySection
              guidance={guidance}
              compact={compact}
              onGoToOverview={handleGoToOverview}
            />
          )}

          {activeSection === 'impact' && (
            <EnvironmentalImpactSection
              guidance={guidance}
              airQuality={assistant.liveAirQuality}
              manualAqi={assistant.profile.manualAqi}
              compact={compact}
              onGoToOverview={handleGoToOverview}
            />
          )}

          {activeSection === 'community' && (
            <CommunityAwarenessSection
              city={assistant.profile.city}
              airQuality={assistant.liveAirQuality}
              manualAqi={assistant.profile.manualAqi}
              guidance={guidance}
              compact={compact}
            />
          )}

          {activeSection === 'safety' && (
            <SafetyGuidanceSection
              guidance={guidance}
              compact={compact}
              onGoToOverview={handleGoToOverview}
            />
          )}

          {activeSection === 'preferences' && (
            <PreferencesSection
              preferences={assistant.preferences}
              hasPlan={Boolean(guidance)}
              onUpdatePreferences={assistant.updatePreferences}
              onResetPreferences={assistant.resetPreferences}
              onClearPlan={assistant.clearPlanOnly}
              onResetAll={assistant.resetAll}
            />
          )}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <DashboardShell />
    </ErrorBoundary>
  );
}
