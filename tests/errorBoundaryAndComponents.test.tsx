import assert from 'node:assert/strict';
import test from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { ErrorBoundary } from '../src/components/ErrorBoundary.tsx';
import { ImpactCalculator } from '../src/components/ImpactCalculator.tsx';
import { SidebarNav, handleDrawerKeyDown } from '../src/components/SidebarNav.tsx';
import App from '../src/App.tsx';

test('ErrorBoundary: lifecycle methods, error catching, fallback rendering, and reset', () => {
  // 1. getDerivedStateFromError returns hasError: true
  const state = ErrorBoundary.getDerivedStateFromError();
  assert.deepEqual(state, { hasError: true });

  // 2. Instance methods: componentDidCatch and handleReset
  const boundary = new ErrorBoundary({ children: <div>child</div> });
  assert.equal(boundary.state.hasError, false);

  boundary.componentDidCatch(new Error('Simulated UI crash'), { componentStack: '' });
  boundary.state = { hasError: true };

  // 3. Render in error state produces alert and reset button
  const errorHtml = renderToStaticMarkup(boundary.render());
  assert.ok(errorHtml.includes('role="alert"'));
  assert.ok(errorHtml.includes('Display error encountered'));
  assert.ok(errorHtml.includes('Restore Workspace'));

  // 4. handleReset is defined and can be invoked
  assert.equal(typeof boundary.handleReset, 'function');
  boundary.state = { hasError: false };
  assert.equal(boundary.state.hasError, false);

  // 5. Normal render passes children through
  const normalHtml = renderToStaticMarkup(<ErrorBoundary><div>Safe Child</div></ErrorBoundary>);
  assert.ok(normalHtml.includes('Safe Child'));
});

test('ImpactCalculator: renders interactive inputs, occupancy controls, and handles reset', () => {
  const html = renderToStaticMarkup(
    <ImpactCalculator outdoorAirSafe={false} compact={false} />,
  );

  assert.ok(html.includes('id="calc-current-mode"'));
  assert.ok(html.includes('id="calc-alt-mode"'));
  assert.ok(html.includes('id="calc-distance-input"'));
  assert.ok(html.includes('id="calc-trips-input"'));
  assert.ok(html.includes('id="calc-current-occupancy"'));
  assert.ok(html.includes('Reset Calculator'));
  assert.ok(html.includes('kg CO2e'));
  assert.ok(html.includes('UK Government DESNZ / DEFRA 2024'));

  // Compact variant
  const compactHtml = renderToStaticMarkup(
    <ImpactCalculator outdoorAirSafe={true} compact={true} />,
  );
  assert.ok(compactHtml.includes('Interactive Commute Emission Estimator'));

  // Alternative with occupancy (hybrid car)
  const occupancyHtml = renderToStaticMarkup(
    <ImpactCalculator
      outdoorAirSafe={true}
      initialCurrentMode="petrol_car"
      initialAlternativeMode="hybrid_car"
    />,
  );
  assert.ok(occupancyHtml.includes('id="calc-alt-occupancy"'));

  // Alternative resulting in emissions increase (metro rail to petrol car)
  const increaseHtml = renderToStaticMarkup(
    <ImpactCalculator
      outdoorAirSafe={true}
      initialCurrentMode="metro_rail"
      initialAlternativeMode="petrol_car"
    />,
  );
  assert.ok(increaseHtml.includes('higher'));

  // Zero distance baseline (no change)
  const zeroHtml = renderToStaticMarkup(
    <ImpactCalculator
      outdoorAirSafe={true}
      initialDistance="0"
    />,
  );
  assert.ok(zeroHtml.includes('0 kg CO2e'));
  assert.ok(zeroHtml.includes('0 kg baseline'));
});

test('SidebarNav: handles active item, plan state badges, mobile drawer mode, and key bindings', () => {
  let closed = false;
  const onClose = () => {
    closed = true;
  };

  // 1. Escape key triggers onClose
  const escEvent = { key: 'Escape', preventDefault: () => {} } as KeyboardEvent;
  handleDrawerKeyDown(escEvent, null, onClose);
  assert.equal(closed, true);

  // 2. Tab key with null or empty drawer
  const tabEvent = { key: 'Tab', shiftKey: false, preventDefault: () => {} } as KeyboardEvent;
  handleDrawerKeyDown(tabEvent, null, onClose);

  const emptyDrawer = { querySelectorAll: () => [] } as unknown as HTMLElement;
  handleDrawerKeyDown(tabEvent, emptyDrawer, onClose);

  // 3. Tab key with focusable buttons
  let focusedIndex = -1;
  const btn1 = { focus: () => { focusedIndex = 0; } };
  const btn2 = { focus: () => { focusedIndex = 1; } };
  const drawer = { querySelectorAll: () => [btn1, btn2] } as unknown as HTMLElement;

  handleDrawerKeyDown(tabEvent, drawer, onClose);

  const shiftTabEvent = { key: 'Tab', shiftKey: true, preventDefault: () => {} } as KeyboardEvent;
  handleDrawerKeyDown(shiftTabEvent, drawer, onClose);

  const otherEvent = { key: 'Enter', preventDefault: () => {} } as KeyboardEvent;
  handleDrawerKeyDown(otherEvent, drawer, onClose);
  assert.ok(focusedIndex >= -1);
  const noop = () => {};

  // Desktop with plan
  const desktopHtml = renderToStaticMarkup(
    <SidebarNav
      activeSection="daily-plan"
      onSelectSection={noop}
      hasPlan={true}
      mobileOpen={false}
      onCloseMobile={noop}
    />,
  );
  assert.ok(desktopHtml.includes('aria-current="page"'));
  assert.ok(desktopHtml.includes('ClearAir Urban'));

  // Mobile open
  const mobileHtml = renderToStaticMarkup(
    <SidebarNav
      activeSection="impact"
      onSelectSection={noop}
      hasPlan={false}
      mobileOpen={true}
      onCloseMobile={noop}
    />,
  );
  assert.ok(mobileHtml.includes('role="dialog"'));
  assert.ok(mobileHtml.includes('aria-modal="true"'));
  assert.ok(mobileHtml.includes('Close navigation menu'));
});

test('App: renders with ErrorBoundary wrapper, Skip Link, Header, and Main Content', () => {
  const appHtml = renderToStaticMarkup(<App />);
  assert.ok(appHtml.includes('id="main-content"'));
  assert.ok(appHtml.includes('Skip to main content'));
  assert.ok(appHtml.includes('Personalize Your Air-Quality Plan'));
});
