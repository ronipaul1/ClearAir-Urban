import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import type { GuidanceApiResponse } from '../shared/types.ts';
import { classifyUsAqi } from '../shared/validation.ts';
import App from '../src/App.tsx';
import { AirQualitySection } from '../src/components/AirQualitySection.tsx';
import { AqiStatusPanel } from '../src/components/AqiStatusPanel.tsx';
import { CommunityAwarenessSection } from '../src/components/CommunityAwarenessSection.tsx';
import { DailyPlanSection } from '../src/components/DailyPlanSection.tsx';
import { EnvironmentalImpactSection } from '../src/components/EnvironmentalImpactSection.tsx';
import { IndoorAirSection } from '../src/components/IndoorAirSection.tsx';
import { OverviewSection } from '../src/components/OverviewSection.tsx';
import { PreferencesSection } from '../src/components/PreferencesSection.tsx';
import { ProfileForm } from '../src/components/ProfileForm.tsx';
import { SafetyGuidanceSection } from '../src/components/SafetyGuidanceSection.tsx';
import { SidebarNav } from '../src/components/SidebarNav.tsx';
import { SustainabilitySection } from '../src/components/SustainabilitySection.tsx';
import { DEFAULT_PROFILE } from '../src/constants/options.ts';

const noop = () => {};

function buildSampleGuidance(aqiValue = 235): GuidanceApiResponse {
  const sampleRec = {
    id: 'morning-1',
    title: 'Seal windows during morning inversion',
    action: 'Keep exterior windows closed and run HEPA filtration on medium.',
    reason: 'Early-morning winter inversions concentrate combustion PM2.5 near street level.',
    impact: 'Limits infiltration of fine particulates into bedrooms and living spaces.',
    priority: 'high' as const,
    practicality: 'No cost · Immediate',
    category: 'Ventilation',
    limitations: 'Use kitchen range hood during cooking.',
  };

  return {
    plan: {
      summary: 'High winter smog calls for indoor filtration and enclosed commute choices.',
      pollution_context: 'Calm cold air traps fine particulates close to ground level.',
      morning_actions: [sampleRec],
      midday_actions: [{ ...sampleRec, id: 'midday-1', title: 'Consolidate midday errands', priority: 'medium' }],
      evening_actions: [{ ...sampleRec, id: 'evening-1', title: 'Prepare clean-air bedroom', priority: 'low' }],
      indoor_air_quality: [{ ...sampleRec, id: 'indoor-1' }],
      sustainable_alternatives: [{ ...sampleRec, id: 'sust-1', title: 'Use enclosed metro rail', category: 'Commute' }],
      environmental_impact: [
        {
          id: 'impact-1',
          title: 'Avoiding cold-start solo vehicle trips',
          why_it_matters: 'Cold winter engines emit elevated particulates and nitrogen oxides.',
          emission_mechanism: 'Consolidating trips reduces repeated cold-engine combustion cycles.',
          exposure_benefit: 'Reduces time spent near congested tailpipe corridors.',
          resource_savings: 'Lowers household fuel usage over weekly routines.',
          alternative_comparison: 'Shared enclosed transit reduces per-passenger street emissions.',
        },
      ],
      safety_notes: [
        {
          id: 'safety-1',
          title: 'Seek medical care for breathing symptoms',
          audience: 'Children, older adults, and people with asthma',
          guidance: 'Consult a healthcare professional promptly if wheezing or chest tightness occurs.',
          urgency: 'medical_attention',
        },
      ],
      data_limitations: ['Modelled AQI may differ from hyper-local street monitors.'],
    },
    airQuality: {
      status: 'available',
      source: 'Open-Meteo Air Quality API (CAMS / Global Model)',
      resolvedLocation: 'New Delhi, Delhi, India',
      latitude: 28.61,
      longitude: 77.21,
      observedAt: '2026-11-28T08:00',
      timezone: 'Asia/Kolkata',
      fetchedAt: '2026-11-28T08:05:00.000Z',
      usAqi: aqiValue,
      europeanAqi: 112,
      pm25: 185.2,
      pm10: 240.5,
      nitrogenDioxide: 64.1,
      ozone: 22.0,
      units: { pm25: 'μg/m³', pm10: 'μg/m³', nitrogenDioxide: 'μg/m³', ozone: 'μg/m³' },
      regionalScaleNote: 'US EPA AQI and EAQI differ in breakpoints.',
    },
    effectiveAqi: {
      value: aqiValue,
      source: 'live_us_aqi',
      scale: 'US EPA AQI (0-500)',
      classification: classifyUsAqi(aqiValue),
    },
    generatedAt: '2026-11-28T08:05:10.000Z',
    cached: false,
  };
}

test('UI & A11y: App initializes with semantic landmarks, skip link, aria-live region, and accessible form labels', () => {
  const html = renderToStaticMarkup(<App />);

  assert.ok(html.includes('href="#main-content"'), 'Missing skip-to-content link');
  assert.ok(html.includes('aria-live="polite"'), 'Missing polite aria-live status region');
  assert.ok(html.includes('<aside'), 'Missing aside landmark');
  assert.ok(html.includes('<header'), 'Missing header landmark');
  assert.ok(html.includes('<nav aria-label="Primary dashboard sections"'), 'Missing labelled nav landmark');
  assert.ok(html.includes('<main id="main-content"'), 'Missing main landmark');
  assert.ok(html.includes('aria-current="page"'), 'Missing aria-current on active navigation item');
  assert.ok(html.includes('for="city-input"') && html.includes('id="city-input"'), 'Missing city label/input association');
  assert.ok(html.includes('for="manual-aqi-input"') && html.includes('id="manual-aqi-input"'), 'Missing AQI label/input association');
});

test('UI & A11y: ProfileForm renders accessible inline validation alerts and safely escapes untrusted text', () => {
  const html = renderToStaticMarkup(
    <ProfileForm
      profile={{ ...DEFAULT_PROFILE, city: '<script>alert(1)</script>' }}
      manualAqiText="999"
      fieldErrors={{
        city: 'City or location is required.',
        manualAqi: 'Manual AQI must be between 0 and 500 (US EPA scale).',
      }}
      isLookingUpAqi={false}
      isGenerating={false}
      onUpdateField={noop}
      onUpdateManualAqi={noop}
      onToggleIndoorResource={noop}
      onToggleSustainabilityGoal={noop}
      onLookupAqi={noop}
      onSubmit={noop}
      onReset={noop}
    />,
  );

  assert.ok(html.includes('aria-invalid="true"'));
  assert.ok(html.includes('id="city-error" role="alert"'));
  assert.ok(html.includes('id="aqi-error" role="alert"'));
  assert.equal(html.includes('<script>alert(1)</script>'), false, 'Untrusted script tag must be escaped');
  assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
});

test('UI & Data Accuracy: AqiStatusPanel renders live units/timestamps and honest unavailable state without fake readings', () => {
  const sample = buildSampleGuidance(185);
  const availableHtml = renderToStaticMarkup(
    <AqiStatusPanel
      airQuality={sample.airQuality}
      manualAqi={null}
      isLookingUp={false}
      lookupError={null}
    />,
  );
  assert.ok(availableHtml.includes('US AQI 185'));
  assert.ok(availableHtml.includes('Unhealthy'));
  assert.ok(availableHtml.includes('Level 4 of 6'));
  assert.ok(availableHtml.includes('185.2 μg/m³'));
  assert.ok(availableHtml.includes('2026-11-28T08:00'));

  const unavailableHtml = renderToStaticMarkup(
    <AqiStatusPanel
      airQuality={{
        status: 'unavailable',
        source: 'Open-Meteo Air Quality API',
        queriedLocation: 'UnknownTown',
        fetchedAt: '2026-11-28T08:05:00.000Z',
        reason: 'Live air-quality data is temporarily unavailable.',
        manualFallbackRecommended: true,
      }}
      manualAqi={null}
      isLookingUp={false}
      lookupError={null}
    />,
  );
  assert.ok(unavailableHtml.includes('Live air-quality data is currently unavailable'));
  assert.ok(unavailableHtml.includes('No simulated readings are shown'));
  assert.equal(unavailableHtml.includes('US AQI '), false);
});

test('UI States: OverviewSection renders loading skeleton, retryable error alert, and populated executive summary', () => {
  const loadingHtml = renderToStaticMarkup(
    <OverviewSection
      profile={{ ...DEFAULT_PROFILE, city: 'New Delhi' }}
      manualAqiText=""
      fieldErrors={{}}
      liveAirQuality={null}
      isLookingUpAqi={false}
      aqiLookupError={null}
      guidance={null}
      isGenerating={true}
      generationError={null}
      compact={false}
      onUpdateField={noop}
      onUpdateManualAqi={noop}
      onToggleIndoorResource={noop}
      onToggleSustainabilityGoal={noop}
      onLookupAqi={noop}
      onSubmit={noop}
      onReset={noop}
      onNavigate={noop}
    />,
  );
  assert.ok(loadingHtml.includes('role="status"'));
  assert.ok(loadingHtml.includes('aria-busy="true"'));

  const errorHtml = renderToStaticMarkup(
    <OverviewSection
      profile={{ ...DEFAULT_PROFILE, city: 'New Delhi' }}
      manualAqiText=""
      fieldErrors={{}}
      liveAirQuality={null}
      isLookingUpAqi={false}
      aqiLookupError={null}
      guidance={null}
      isGenerating={false}
      generationError={{
        code: 'AI_TIMEOUT',
        message: 'The guidance request timed out.',
        retryable: true,
      }}
      compact={false}
      onUpdateField={noop}
      onUpdateManualAqi={noop}
      onToggleIndoorResource={noop}
      onToggleSustainabilityGoal={noop}
      onLookupAqi={noop}
      onSubmit={noop}
      onReset={noop}
      onNavigate={noop}
    />,
  );
  assert.ok(errorHtml.includes('role="alert"'));
  assert.ok(errorHtml.includes('Retry Request'));
});

test('UI Sections: Daily Plan, Indoor Air ventilation gate, Sustainability, Impact, Safety, Air Quality table, Preferences, and Mobile Dialog render accurately', () => {
  const sample = buildSampleGuidance(235);

  const dailyHtml = renderToStaticMarkup(
    <DailyPlanSection
      guidance={sample}
      completedActions={{ 'morning-1': true }}
      compact={false}
      onToggleComplete={noop}
      onGoToOverview={noop}
    />,
  );
  assert.ok(dailyHtml.includes('Morning Routine'));
  assert.ok(dailyHtml.includes('Midday Routine'));
  assert.ok(dailyHtml.includes('Evening Routine'));
  assert.ok(dailyHtml.includes('1/3 completed'));

  const indoorUnsafeHtml = renderToStaticMarkup(
    <IndoorAirSection guidance={sample} compact={false} onGoToOverview={noop} />,
  );
  assert.ok(indoorUnsafeHtml.includes('Avoid opening windows during unverified or elevated outdoor smog'));

  const safeSample = buildSampleGuidance(32);
  const indoorSafeHtml = renderToStaticMarkup(
    <IndoorAirSection guidance={safeSample} compact={false} onGoToOverview={noop} />,
  );
  assert.ok(indoorSafeHtml.includes('Outdoor AQI currently permits brief cross-ventilation'));

  const sustHtml = renderToStaticMarkup(
    <SustainabilitySection guidance={sample} compact={false} onGoToOverview={noop} />,
  );
  assert.ok(sustHtml.includes('Safety-first sustainability principle'));

  const impactHtml = renderToStaticMarkup(
    <EnvironmentalImpactSection
      guidance={sample}
      airQuality={sample.airQuality}
      manualAqi={null}
      compact={false}
      onGoToOverview={noop}
    />,
  );
  assert.ok(impactHtml.includes('Interactive Commute Emission Estimator'));
  assert.ok(impactHtml.includes('UK Government DESNZ / DEFRA 2024'));
  assert.ok(impactHtml.includes('Emission reduction mechanism'));
  assert.ok(impactHtml.includes('Transparency on estimates vs. measurements'));

  const communityHtml = renderToStaticMarkup(
    <CommunityAwarenessSection
      city="New Delhi, India"
      airQuality={sample.airQuality}
      manualAqi={null}
      guidance={sample}
      compact={false}
    />,
  );
  assert.ok(communityHtml.includes('Family Pollution-Safety Checklist'));
  assert.ok(communityHtml.includes('School &amp; Neighborhood Action Checklist'));
  assert.ok(communityHtml.includes('Shareable Family &amp; Community Summary'));
  assert.ok(communityHtml.includes('New Delhi, India'));

  const safetyHtml = renderToStaticMarkup(
    <SafetyGuidanceSection guidance={sample} compact={false} onGoToOverview={noop} />,
  );
  assert.ok(safetyHtml.includes('General guidance is not medical advice'));
  assert.ok(safetyHtml.includes('Seek medical care if present'));

  const aqHtml = renderToStaticMarkup(
    <AirQualitySection
      airQuality={sample.airQuality}
      manualAqi={null}
      isLookingUp={false}
      lookupError={null}
      guidance={sample}
      showRegionalScaleGuide={true}
      compact={false}
      onGoToOverview={noop}
    />,
  );
  assert.ok(aqHtml.includes('<table'));
  assert.ok(aqHtml.includes('<caption class="sr-only">'));
  assert.ok(aqHtml.includes('scope="col"'));

  const prefsHtml = renderToStaticMarkup(
    <PreferencesSection
      preferences={{ density: 'comfortable', reducedMotion: true, showRegionalScaleGuide: true }}
      hasPlan={true}
      onUpdatePreferences={noop}
      onResetPreferences={noop}
      onClearPlan={noop}
      onResetAll={noop}
    />,
  );
  assert.ok(prefsHtml.includes('Reduce interface motion'));

  const mobileNavHtml = renderToStaticMarkup(
    <SidebarNav
      activeSection="overview"
      onSelectSection={noop}
      hasPlan={false}
      mobileOpen={true}
      onCloseMobile={noop}
    />,
  );
  assert.ok(mobileNavHtml.includes('role="dialog"'));
  assert.ok(mobileNavHtml.includes('aria-modal="true"'));
  assert.ok(mobileNavHtml.includes('aria-label="Close navigation menu"'));
});

test('UI Empty & Populated States: guidance sections guide users back to Overview when no plan exists, while calculator and overview summary render cleanly', () => {
  const emptyDaily = renderToStaticMarkup(
    <DailyPlanSection
      guidance={null}
      completedActions={{}}
      compact={true}
      onToggleComplete={noop}
      onGoToOverview={noop}
    />,
  );
  assert.ok(emptyDaily.includes('Go to Overview &amp; Generate Plan'));

  const emptyIndoor = renderToStaticMarkup(
    <IndoorAirSection guidance={null} compact={true} onGoToOverview={noop} />,
  );
  assert.ok(emptyIndoor.includes('Go to Overview &amp; Generate Plan'));

  const emptySust = renderToStaticMarkup(
    <SustainabilitySection guidance={null} compact={true} onGoToOverview={noop} />,
  );
  assert.ok(emptySust.includes('Go to Overview &amp; Generate Plan'));

  const emptySafety = renderToStaticMarkup(
    <SafetyGuidanceSection guidance={null} compact={true} onGoToOverview={noop} />,
  );
  assert.ok(emptySafety.includes('General guidance is not medical advice'));
  assert.ok(emptySafety.includes('Configure Profile'));

  const emptyImpact = renderToStaticMarkup(
    <EnvironmentalImpactSection
      guidance={null}
      airQuality={null}
      manualAqi={null}
      compact={false}
      onGoToOverview={noop}
    />,
  );
  assert.ok(emptyImpact.includes('Interactive Commute Emission Estimator'));
  assert.ok(emptyImpact.includes('Go to Overview &amp; Generate Plan'));

  const sample = buildSampleGuidance(165);
  const populatedOverview = renderToStaticMarkup(
    <OverviewSection
      profile={{
        city: 'New Delhi, India',
        manualAqi: 165,
        commuteMethod: 'car_solo',
        householdInfo: 'Family of four',
        outdoorHabits: 'school_dropoffs',
        mainConcern: 'winter_smog',
        indoorResources: ['hepa_purifier'],
        sustainabilityGoals: ['cut_car_trips'],
      }}
      manualAqiText="165"
      fieldErrors={{}}
      liveAirQuality={sample.airQuality}
      isLookingUpAqi={false}
      aqiLookupError={null}
      guidance={sample}
      isGenerating={false}
      generationError={null}
      compact={false}
      onUpdateField={noop}
      onUpdateManualAqi={noop}
      onToggleIndoorResource={noop}
      onToggleSustainabilityGoal={noop}
      onLookupAqi={noop}
      onSubmit={noop}
      onReset={noop}
      onNavigate={noop}
    />,
  );
  assert.ok(populatedOverview.includes('Executive Summary'));
  assert.ok(populatedOverview.includes('Daily Routine'));
  assert.ok(populatedOverview.includes('Indoor Air'));
  assert.ok(populatedOverview.includes('Regenerate'));
});

