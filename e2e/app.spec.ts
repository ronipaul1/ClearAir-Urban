import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const MOCK_LIVE_AQI = {
  status: 'available',
  source: 'Open-Meteo Air Quality API (CAMS / Global Model)',
  resolvedLocation: 'New Delhi, Delhi, India',
  country: 'India',
  latitude: 28.6139,
  longitude: 77.209,
  observedAt: '2026-11-28T08:00',
  timezone: 'Asia/Kolkata',
  fetchedAt: '2026-11-28T08:05:00.000Z',
  usAqi: 242,
  europeanAqi: 108,
  pm25: 192.4,
  pm10: 256.8,
  nitrogenDioxide: 62.5,
  ozone: 19.3,
  units: {
    pm25: 'μg/m³',
    pm10: 'μg/m³',
    nitrogenDioxide: 'μg/m³',
    ozone: 'μg/m³',
  },
  regionalScaleNote:
    'Displayed live readings include US EPA AQI (0–500) and European AQI (0–100+); national indices such as India NAQI or China AQI use different breakpoints and averaging periods.',
};

const MOCK_UNAVAILABLE_AQI = {
  status: 'unavailable',
  source: 'Open-Meteo Air Quality API',
  queriedLocation: 'RemoteValley',
  fetchedAt: '2026-11-28T08:05:00.000Z',
  reason: 'Live air-quality data is temporarily unavailable.',
  manualFallbackRecommended: true,
};

const MOCK_GUIDANCE_RESPONSE = {
  plan: {
    summary:
      'Severe winter smog in New Delhi requires sealing indoor living rooms, running HEPA filtration, and shifting commutes to enclosed transit.',
    pollution_context:
      'Cold overnight air creates a winter temperature inversion that traps fine PM2.5 particles near ground level.',
    morning_actions: [
      {
        id: 'morning-1',
        title: 'Keep windows sealed during morning inversion',
        action: 'Keep all exterior doors and windows closed and run HEPA filtration on medium.',
        reason: 'Early-morning inversions trap traffic and heating particulates at street level.',
        impact: 'Limits infiltration of fine winter PM2.5 into bedrooms and family spaces.',
        priority: 'high',
        practicality: 'No cost · Immediate',
        category: 'Ventilation',
        limitations: 'Use kitchen range hood during cooking so indoor smoke does not build up.',
      },
      {
        id: 'morning-2',
        title: 'Wear fitted N95 masks on school transit walk',
        action: 'Use well-fitting N95/KN95 respirators for unavoidable outdoor segments.',
        reason: 'Standard cloth masks do not reliably block fine PM2.5.',
        impact: 'Reduces inhaled particulate load during commute exposure.',
        priority: 'medium',
        practicality: 'Low effort',
        category: 'Commute',
      },
    ],
    midday_actions: [
      {
        id: 'midday-1',
        title: 'Move outdoor exercise indoors',
        action: 'Replace outdoor jogging with indoor stretching or low-dust mobility exercises.',
        reason: 'Heavy outdoor breathing draws higher particulate volumes deeper into lungs.',
        impact: 'Prevents acute respiratory irritation during Very Unhealthy AQI.',
        priority: 'high',
        practicality: 'No cost',
        category: 'Outdoor Activity',
      },
    ],
    evening_actions: [
      {
        id: 'evening-1',
        title: 'Run kitchen hood and damp-wipe dusty surfaces',
        action: 'Ventilate stove fumes mechanically and clean with damp microfiber cloths.',
        reason: 'Cooking fumes and dry sweeping add indoor fine particles when windows stay shut.',
        impact: 'Maintains cleaner indoor bedroom air overnight.',
        priority: 'low',
        practicality: 'Low effort · 10 min',
        category: 'Indoor Air',
      },
    ],
    indoor_air_quality: [
      {
        id: 'indoor-1',
        title: 'Create one clean-air room with continuous HEPA',
        action: 'Close doors to one main bedroom and run the HEPA unit continuously.',
        reason: 'Concentrating filtration in one room achieves cleaner indoor air faster.',
        impact: 'Provides a safer recovery space for children and older family members.',
        priority: 'high',
        practicality: 'Uses existing HEPA filter',
        category: 'Filtration',
        limitations: 'Do not open exterior windows while outdoor AQI remains above 100.',
      },
    ],
    sustainable_alternatives: [
      {
        id: 'sust-1',
        title: 'Switch solo drives to enclosed metro rail',
        action: 'Use enclosed metro rail or coordinated carpool rather than solo cold-start driving.',
        reason: 'Shared enclosed transit protects respiratory health while cutting per-rider emissions.',
        impact: 'Reduces street-level exhaust emissions without increasing outdoor smog inhalation.',
        priority: 'high',
        practicality: 'Moderate effort',
        category: 'Mobility',
      },
    ],
    environmental_impact: [
      {
        id: 'impact-1',
        title: 'Eliminating winter cold-start solo vehicle trips',
        why_it_matters: 'Cold-start engines emit elevated particulates and nitrogen oxides.',
        emission_mechanism: 'Consolidating trips avoids repeated inefficient cold-engine starts.',
        exposure_benefit: 'Reduces time spent idling along congested high-PM2.5 roads.',
        resource_savings: 'Lowers household weekly fuel usage.',
        alternative_comparison: 'Enclosed metro rail outperforms solo driving on both emissions and exposure.',
      },
    ],
    safety_notes: [
      {
        id: 'safety-1',
        title: 'Protect children and older adults during health alerts',
        audience: 'Children, older adults, and people with asthma',
        guidance:
          'Avoid outdoor exertion and seek prompt professional medical care for wheezing, shortness of breath, or chest tightness.',
        urgency: 'medical_attention',
      },
    ],
    data_limitations: [
      'Open-Meteo readings are model-derived estimates and may differ from street-level monitors.',
      'Guidance is informational and does not replace professional medical advice.',
    ],
  },
  airQuality: MOCK_LIVE_AQI,
  effectiveAqi: {
    value: 242,
    source: 'live_us_aqi',
    scale: 'US EPA AQI (0-500)',
    classification: {
      band: 'very_unhealthy',
      label: 'Very Unhealthy',
      rangeLabel: '201–300 US AQI',
      shortGuidance:
        'Health alert: elevated risk for everyone. Avoid outdoor exertion and keep windows sealed.',
      ventilationSafe: false,
      outdoorExerciseSafe: false,
    },
  },
  generatedAt: '2026-11-28T08:05:10.000Z',
  cached: false,
};

async function assertZeroAxeViolations(page: Page, contextName: string) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();

  const seriousOrCritical = results.violations.filter(
    (v) => v.impact === 'critical' || v.impact === 'serious' || v.impact === 'moderate',
  );
  expect(
    seriousOrCritical,
    `Accessibility violations in ${contextName}: ${JSON.stringify(
      seriousOrCritical.map((v) => ({ id: v.id, impact: v.impact, help: v.help })),
    )}`,
  ).toEqual([]);
}

async function assertNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => {
    return document.documentElement.scrollWidth - document.documentElement.clientWidth;
  });
  expect(overflow, 'Detected horizontal overflow beyond viewport width').toBeLessThanOrEqual(1);
}

test.describe('ClearAir Urban E2E & WCAG 2.2 AA Accessibility Verification', () => {
  test('production load, form validation, full recommendation workflow, navigation, calculator, community, preferences, and axe scans', async ({
    page,
    browserName,
  }, testInfo) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });
    page.on('pageerror', (err) => {
      consoleErrors.push(err.message);
    });

    let recommendationRequests = 0;
    await page.route('**/api/air-quality*', async (route) => {
      const url = route.request().url();
      if (url.includes('RemoteValley')) {
        await route.fulfill({ status: 200, json: MOCK_UNAVAILABLE_AQI });
      } else {
        await route.fulfill({ status: 200, json: MOCK_LIVE_AQI });
      }
    });

    await page.route('**/api/recommendations', async (route) => {
      recommendationRequests += 1;
      await new Promise((r) => setTimeout(r, 200));
      await route.fulfill({ status: 200, json: MOCK_GUIDANCE_RESPONSE });
    });

    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Urban Air Quality/i })).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await assertZeroAxeViolations(page, `${testInfo.project.name} initial dashboard`);

    // 1. Validation error & automatic focus management
    await page.getByRole('button', { name: 'Generate Air-Quality Plan' }).click();
    await expect(page.locator('#city-error')).toBeVisible();
    await expect(page.locator('#city-input')).toBeFocused();
    await assertZeroAxeViolations(page, `${testInfo.project.name} validation error state`);

    // 2. Manual AQI invalid bounds check
    await page.locator('#city-input').fill('New Delhi, India');
    await page.locator('#manual-aqi-input').fill('999');
    await expect(page.locator('#aqi-error')).toContainText('between 0 and 500');
    await page.locator('#manual-aqi-input').fill('');

    // 3. Live AQI lookup (available with model-derived disclosure & units)
    await page.getByRole('button', { name: 'Check Live AQI' }).click();
    await expect(page.getByText('US AQI 242')).toBeVisible();
    await expect(page.getByText('192.4 μg/m³')).toBeVisible();
    await expect(page.getByText(/model-derived estimate/i)).toBeVisible();

    // 4. Fill optional fields & generate plan (also verify duplicate submit guard while in-flight)
    await page.locator('#household-input').fill('Family of four with two children');
    const submitBtn = page.locator('form button[type="submit"]');
    await submitBtn.click();
    await expect(submitBtn).toBeDisabled();
    // Attempt forced form submission while request is in-flight
    await page.locator('form').evaluate((form) => {
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    await expect(page.getByRole('heading', { name: 'Executive Summary' })).toBeVisible();
    expect(recommendationRequests).toBe(1);
    await assertZeroAxeViolations(page, `${testInfo.project.name} populated overview`);

    // Helper to navigate cleanly on both desktop sidebar and mobile/tablet drawer
    const isNarrow = (page.viewportSize()?.width ?? 1440) < 1024;
    const navigateTo = async (label: string) => {
      if (isNarrow) {
        const openBtn = page.getByRole('button', { name: 'Open navigation menu' });
        await openBtn.click();
        const dialog = page.getByRole('dialog', { name: 'Dashboard navigation' });
        await expect(dialog).toBeVisible();
        await dialog.getByRole('button', { name: label, exact: true }).click();
        await expect(dialog).toBeHidden();
      } else {
        await page
          .getByRole('navigation', { name: 'Primary dashboard sections' })
          .getByRole('button', { name: label, exact: true })
          .click();
      }
    };

    // 5. Daily Plan: Morning/Midday/Evening + filter + completion checkbox
    await navigateTo('Daily Plan');
    await expect(page.getByRole('heading', { name: 'Morning Routine' })).toBeVisible();
    await expect(page.getByText('0/4 completed')).toBeVisible();
    await page.getByRole('checkbox', { name: /Keep windows sealed/i }).check();
    await expect(page.getByText('1/4 completed')).toBeVisible();
    await page.getByRole('button', { name: 'High priority' }).click();
    await expect(page.getByText('Wear fitted N95 masks on school transit walk')).toBeHidden();
    await page.getByRole('button', { name: 'All priorities' }).click();
    await assertNoHorizontalOverflow(page);

    // 6. Indoor Air: ventilation caution gate when AQI is 242
    await navigateTo('Indoor Air');
    await expect(
      page.getByText(/Avoid opening windows during unverified or elevated outdoor smog/i),
    ).toBeVisible();

    // 7. Sustainability: safety-first principle
    await navigateTo('Sustainability');
    await expect(page.getByText('Safety-first sustainability principle')).toBeVisible();

    // 8. Impact: Interactive Commute Calculator + AI explanations
    await navigateTo('Impact');
    await expect(page.getByRole('heading', { name: 'Interactive Commute Emission Estimator' })).toBeVisible();
    await expect(page.getByText('-16.2 kg CO2e')).toBeVisible();
    await page.locator('#calc-alt-mode').selectOption('walking_cycling');
    await expect(page.getByText(/Health safety caution/i)).toBeVisible();
    await assertZeroAxeViolations(page, `${testInfo.project.name} impact calculator`);

    // 9. Community Awareness: interactive checklist + copyable summary
    await navigateTo('Community');
    await expect(page.getByRole('heading', { name: 'Family Pollution-Safety Checklist' })).toBeVisible();
    await page.getByRole('checkbox', { name: /Designate one clean-air room/i }).check();
    await expect(page.getByText('1/8 prepared')).toBeVisible();
    await expect(page.locator('pre')).toContainText('New Delhi, India');
    await assertZeroAxeViolations(page, `${testInfo.project.name} community awareness`);

    // 10. Safety & Air Quality & Preferences
    await navigateTo('Safety');
    await expect(page.getByText('General guidance is not medical advice')).toBeVisible();

    await navigateTo('Air Quality');
    await expect(page.getByRole('table')).toBeVisible();

    await navigateTo('Preferences');
    await page.getByRole('button', { name: 'compact' }).click();
    await page.getByRole('checkbox', { name: /Reduce interface motion/i }).check();

    // 11. Mobile modal keyboard focus trap & Escape focus restoration
    if (isNarrow) {
      const menuBtn = page.getByRole('button', { name: 'Open navigation menu' });
      await menuBtn.click();
      const dialog = page.getByRole('dialog', { name: 'Dashboard navigation' });
      await expect(dialog).toBeVisible();
      await expect(page.getByRole('button', { name: 'Close navigation menu' })).toBeFocused();
      await assertZeroAxeViolations(page, `${testInfo.project.name} open mobile drawer`);
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(menuBtn).toBeFocused();
    }

    // 12. Reset restores empty state cleanly
    await navigateTo('Overview');
    await page.getByRole('button', { name: 'Reset Form' }).click();
    await expect(page.locator('#city-input')).toHaveValue('');
    await expect(page.getByRole('heading', { name: 'Executive Summary' })).toBeHidden();

    // Ensure zero console or CSP errors during production run
    expect(consoleErrors, `Console errors in ${browserName}: ${consoleErrors.join('; ')}`).toEqual([]);
  });

  test('API failure, malformed response recovery via Retry, unavailable AQI fallback, and stale response protection on Reset', async ({
    page,
  }) => {
    await page.route('**/api/air-quality*', async (route) => {
      await route.fulfill({ status: 200, json: MOCK_UNAVAILABLE_AQI });
    });

    let attempt = 0;
    await page.route('**/api/recommendations', async (route) => {
      attempt += 1;
      if (attempt === 1) {
        await route.fulfill({
          status: 502,
          json: {
            error: {
              code: 'AI_MALFORMED_RESPONSE',
              message: 'AI service returned malformed JSON. Please retry.',
              retryable: true,
            },
          },
        });
      } else if (attempt === 2) {
        await route.fulfill({ status: 200, json: MOCK_GUIDANCE_RESPONSE });
      } else {
        // Delayed response to verify Reset cancels/ignores stale responses
        await new Promise((r) => setTimeout(r, 400));
        await route.fulfill({ status: 200, json: MOCK_GUIDANCE_RESPONSE });
      }
    });

    await page.goto('/');
    await page.locator('#city-input').fill('RemoteValley');
    await page.getByRole('button', { name: 'Check Live AQI' }).click();
    await expect(page.getByText('Live air-quality data is currently unavailable')).toBeVisible();

    // 1. Trigger error state and verify user input is preserved
    await page.getByRole('button', { name: 'Generate Air-Quality Plan' }).click();
    await expect(page.getByRole('heading', { name: 'Could not generate air-quality plan' })).toBeVisible();
    await expect(page.locator('#city-input')).toHaveValue('RemoteValley');
    await assertZeroAxeViolations(page, 'API error state');

    // 2. Retry succeeds
    await page.getByRole('button', { name: 'Retry Request' }).click();
    await expect(page.getByRole('heading', { name: 'Executive Summary' })).toBeVisible();

    // 3. Stale response after Reset does not overwrite clean reset state
    await page.getByRole('button', { name: 'Regenerate' }).click();
    await page.getByRole('button', { name: 'Reset Form' }).click();
    await page.waitForTimeout(500);
    await expect(page.getByRole('heading', { name: 'Executive Summary' })).toBeHidden();
    await expect(page.locator('#city-input')).toHaveValue('');
  });

  test('narrow small-mobile (320x568) and modern-mobile (390x844) viewports have zero horizontal overflow', async ({
    page,
  }) => {
    for (const viewport of [
      { width: 320, height: 568 },
      { width: 390, height: 844 },
    ]) {
      await page.setViewportSize(viewport);
      await page.goto('/');
      await expect(page.getByRole('heading', { name: /Urban Air Quality/i })).toBeVisible();
      await assertNoHorizontalOverflow(page);
    }
  });
});
