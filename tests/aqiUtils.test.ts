import assert from 'node:assert/strict';
import test from 'node:test';
import { classifyUsAqi } from '../shared/validation.ts';

test('classifyUsAqi maps all 6 US EPA AQI bands accurately with ventilation safety flags', () => {
  const good = classifyUsAqi(35);
  assert.equal(good.band, 'good');
  assert.equal(good.ventilationSafe, true);
  assert.equal(good.outdoorExerciseSafe, true);

  const moderate = classifyUsAqi(85);
  assert.equal(moderate.band, 'moderate');
  assert.equal(moderate.ventilationSafe, true);

  const sensitive = classifyUsAqi(125);
  assert.equal(sensitive.band, 'sensitive');
  assert.equal(sensitive.ventilationSafe, false);
  assert.equal(sensitive.outdoorExerciseSafe, false);

  const unhealthy = classifyUsAqi(175);
  assert.equal(unhealthy.band, 'unhealthy');
  assert.equal(unhealthy.ventilationSafe, false);

  const veryUnhealthy = classifyUsAqi(245);
  assert.equal(veryUnhealthy.band, 'very_unhealthy');
  assert.equal(veryUnhealthy.ventilationSafe, false);

  const hazardous = classifyUsAqi(380);
  assert.equal(hazardous.band, 'hazardous');
  assert.equal(hazardous.ventilationSafe, false);
});

test('classifyUsAqi treats unavailable/null readings cautiously without fabricating safe ventilation', () => {
  const missing = classifyUsAqi(null);
  assert.equal(missing.band, 'unknown');
  assert.equal(missing.label, 'AQI Unavailable');
  assert.equal(missing.ventilationSafe, false);
  assert.equal(missing.outdoorExerciseSafe, false);
});
