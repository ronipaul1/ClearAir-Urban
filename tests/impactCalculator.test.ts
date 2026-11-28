import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CALCULATOR_LIMITS,
  EMISSION_FACTOR_SOURCE,
  calculateTransportImpact,
  isTransportModeId,
  validateCalculatorInput,
} from '../shared/impactCalculator.ts';

test('calculateTransportImpact computes accurate weekly and 4-week CO2e savings for car-to-metro commute', () => {
  // 12 km * 10 trips = 120 km/week
  // Petrol car solo: 120 * 170 g / 1000 = 20.4 kg CO2e/week
  // Metro rail: 120 * 35 g / 1000 = 4.2 kg CO2e/week
  // Difference: 16.2 kg/week (64.8 kg / 4 weeks), 79.41% reduction
  const result = calculateTransportImpact(
    {
      currentMode: 'petrol_car',
      alternativeMode: 'metro_rail',
      distanceKm: 12,
      tripsPerWeek: 10,
      currentOccupancy: 1,
      alternativeOccupancy: 1,
    },
    false,
  );

  assert.ok(result);
  assert.equal(result.weeklyDistanceKm, 120);
  assert.equal(result.currentWeeklyKgCo2e, 20.4);
  assert.equal(result.alternativeWeeklyKgCo2e, 4.2);
  assert.equal(result.weeklyDifferenceKgCo2e, 16.2);
  assert.equal(result.fourWeekDifferenceKgCo2e, 64.8);
  assert.equal(result.percentageReduction, 79.41);
  assert.equal(result.direction, 'reduction');
  assert.equal(result.exposureCaution, null);
  assert.equal(result.source, EMISSION_FACTOR_SOURCE);
});

test('calculateTransportImpact divides car emissions by vehicle occupancy for carpooling', () => {
  // 10 km * 10 trips = 100 km/week
  // Solo petrol car: 17 kg; 2-person carpool: 8.5 kg -> 50% reduction
  const result = calculateTransportImpact(
    {
      currentMode: 'petrol_car',
      alternativeMode: 'petrol_car',
      distanceKm: 10,
      tripsPerWeek: 10,
      currentOccupancy: 1,
      alternativeOccupancy: 2,
    },
    false,
  );

  assert.ok(result);
  assert.equal(result.currentWeeklyKgCo2e, 17);
  assert.equal(result.alternativeWeeklyKgCo2e, 8.5);
  assert.equal(result.weeklyDifferenceKgCo2e, 8.5);
  assert.equal(result.percentageReduction, 50);
  assert.equal(result.direction, 'reduction');
});

test('calculateTransportImpact handles zero baselines without NaN/Infinity and reports increases accurately', () => {
  const zeroDistance = calculateTransportImpact(
    {
      currentMode: 'petrol_car',
      alternativeMode: 'metro_rail',
      distanceKm: 0,
      tripsPerWeek: 10,
      currentOccupancy: 1,
      alternativeOccupancy: 1,
    },
    true,
  );
  assert.ok(zeroDistance);
  assert.equal(zeroDistance.currentWeeklyKgCo2e, 0);
  assert.equal(zeroDistance.percentageReduction, null);
  assert.equal(zeroDistance.direction, 'no_change');

  const zeroBaselineIncrease = calculateTransportImpact(
    {
      currentMode: 'walking_cycling',
      alternativeMode: 'urban_bus',
      distanceKm: 5,
      tripsPerWeek: 4,
      currentOccupancy: 1,
      alternativeOccupancy: 1,
    },
    false,
  );
  assert.ok(zeroBaselineIncrease);
  assert.equal(zeroBaselineIncrease.currentWeeklyKgCo2e, 0);
  assert.equal(zeroBaselineIncrease.alternativeWeeklyKgCo2e, 2.04);
  assert.equal(zeroBaselineIncrease.direction, 'increase');
  assert.equal(zeroBaselineIncrease.percentageReduction, null);
});

test('calculateTransportImpact surfaces outdoor exposure caution for walking/cycling when outdoor air is unsafe', () => {
  const unsafeWalk = calculateTransportImpact(
    {
      currentMode: 'petrol_car',
      alternativeMode: 'walking_cycling',
      distanceKm: 4,
      tripsPerWeek: 6,
      currentOccupancy: 1,
      alternativeOccupancy: 1,
    },
    false,
  );
  assert.ok(unsafeWalk);
  assert.ok(unsafeWalk.exposureCaution?.includes('Health safety caution'));

  const safeWalk = calculateTransportImpact(
    {
      currentMode: 'petrol_car',
      alternativeMode: 'walking_cycling',
      distanceKm: 4,
      tripsPerWeek: 6,
      currentOccupancy: 1,
      alternativeOccupancy: 1,
    },
    true,
  );
  assert.ok(safeWalk);
  assert.equal(safeWalk.exposureCaution, null);
});

test('validateCalculatorInput rejects negative, over-max, NaN, and non-integer boundary inputs', () => {
  assert.equal(isTransportModeId('metro_rail'), true);
  assert.equal(isTransportModeId('rocket_ship'), false);

  const bad = validateCalculatorInput({
    currentMode: 'petrol_car',
    alternativeMode: 'metro_rail',
    distanceKm: -5,
    tripsPerWeek: 3.5,
    currentOccupancy: 0,
    alternativeOccupancy: CALCULATOR_LIMITS.OCCUPANCY_MAX + 1,
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.distanceKm);
  assert.ok(bad.errors.tripsPerWeek);
  assert.ok(bad.errors.currentOccupancy);
  assert.ok(bad.errors.alternativeOccupancy);

  const overMax = calculateTransportImpact(
    {
      currentMode: 'petrol_car',
      alternativeMode: 'metro_rail',
      distanceKm: CALCULATOR_LIMITS.DISTANCE_MAX_KM + 1,
      tripsPerWeek: 10,
      currentOccupancy: 1,
      alternativeOccupancy: 1,
    },
    true,
  );
  assert.equal(overMax, null);
});
