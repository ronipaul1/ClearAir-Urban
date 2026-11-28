import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import App, {
  handleGoToOverviewHelper,
  handleHeaderPrimaryActionHelper,
  handleLookupAqiHelper,
  handleSubmitHelper,
} from '../src/App.tsx';
import type { DashboardSection } from '../shared/types.ts';

import { HeaderBar } from '../src/components/HeaderBar.tsx';

const SECTIONS: DashboardSection[] = [
  'overview',
  'air-quality',
  'daily-plan',
  'indoor-air',
  'sustainability',
  'impact',
  'community',
  'safety',
  'preferences',
];

test('App: renders all 9 dashboard sections with accessible landmarks and content', () => {
  for (const section of SECTIONS) {
    const html = renderToStaticMarkup(<App initialSection={section} />);
    assert.ok(html.includes('id="main-content"'), `Section ${section} missing main-content landmark`);
    assert.ok(html.includes('href="#main-content"'), `Section ${section} missing skip link`);

    if (section === 'overview') {
      assert.ok(html.includes('Personalize Your Air-Quality Plan'));
    } else if (section === 'air-quality') {
      assert.ok(html.includes('Air-Quality Status'));
    } else if (section === 'daily-plan') {
      assert.ok(html.includes('Go to Overview &amp; Generate Plan'));
    } else if (section === 'indoor-air') {
      assert.ok(html.includes('Indoor Air-Quality Recommendations'));
    } else if (section === 'sustainability') {
      assert.ok(html.includes('Sustainable Mobility'));
    } else if (section === 'impact') {
      assert.ok(html.includes('Interactive Commute Emission Estimator'));
    } else if (section === 'community') {
      assert.ok(html.includes('Family Pollution-Safety Checklist'));
    } else if (section === 'safety') {
      assert.ok(html.includes('General guidance is not medical advice'));
    } else if (section === 'preferences') {
      assert.ok(html.includes('User Preferences'));
    }
  }
});

test('HeaderBar: primary action renders Regenerate when plan exists and activeSection is not overview', () => {
  let primaryClicked = false;
  let menuOpened = false;

  const withPlanHtml = renderToStaticMarkup(
    <HeaderBar
      activeSection="daily-plan"
      hasPlan={true}
      isGenerating={false}
      mobileNavOpen={false}
      onOpenMobileNav={() => {
        menuOpened = true;
      }}
      onPrimaryAction={() => {
        primaryClicked = true;
      }}
    />,
  );
  assert.ok(withPlanHtml.includes('Refresh Plan'));
  assert.equal(primaryClicked, false);
  assert.equal(menuOpened, false);

  const overviewHtml = renderToStaticMarkup(
    <HeaderBar
      activeSection="overview"
      hasPlan={false}
      isGenerating={false}
      mobileNavOpen={false}
      onOpenMobileNav={() => {}}
      onPrimaryAction={() => {}}
    />,
  );
  assert.ok(overviewHtml.includes('Configure Plan'));

  const generatingHtml = renderToStaticMarkup(
    <HeaderBar
      activeSection="overview"
      hasPlan={true}
      isGenerating={true}
      mobileNavOpen={false}
      onOpenMobileNav={() => {}}
      onPrimaryAction={() => {}}
    />,
  );
  assert.ok(generatingHtml.includes('disabled=""') || generatingHtml.includes('disabled'));
});

test('App: action helpers execute proper callbacks', () => {
  // 1. handleHeaderPrimaryActionHelper with guidance and non-overview section
  let submittedForce = false;
  let activeSec = 'daily-plan';
  handleHeaderPrimaryActionHelper(
    { summary: 'Plan' },
    activeSec as DashboardSection,
    async (force) => {
      submittedForce = Boolean(force);
      return true;
    },
    (sec) => {
      activeSec = sec;
    },
  );
  assert.equal(submittedForce, true);

  // 2. handleHeaderPrimaryActionHelper without guidance or on overview
  let navigatedToOverview = false;
  handleHeaderPrimaryActionHelper(
    null,
    'overview',
    async () => false,
    (sec) => {
      if (sec === 'overview') navigatedToOverview = true;
    },
  );
  assert.equal(navigatedToOverview, true);

  // 3. handleGoToOverviewHelper
  let targetSection = '';
  handleGoToOverviewHelper((sec) => {
    targetSection = sec;
  });
  assert.equal(targetSection, 'overview');

  // 4. handleLookupAqiHelper
  let queriedCity = '';
  handleLookupAqiHelper(async (city) => {
    queriedCity = city ?? '';
  }, 'London');
  assert.equal(queriedCity, 'London');

  // 5. handleSubmitHelper
  let submittedWithForce = false;
  handleSubmitHelper(async (force) => {
    submittedWithForce = Boolean(force);
    return true;
  }, true);
  assert.equal(submittedWithForce, true);
});
