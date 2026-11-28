import assert from 'node:assert/strict';
import test from 'node:test';
import {
  INPUT_LIMITS,
  sanitizePlainText,
  validateCityQuery,
  validateManualAqi,
  validateProfileInput,
} from '../shared/validation.ts';

test('validateCityQuery accepts standard cities and rejects empty/whitespace/HTML/overlong inputs', () => {
  assert.equal(validateCityQuery('New Delhi, India').valid, true);
  assert.equal(validateCityQuery("St. John's (NL)").valid, true);

  // Empty and whitespace-only inputs
  assert.equal(validateCityQuery('').valid, false);
  assert.equal(validateCityQuery('   \t\n  ').valid, false);

  // Too short
  assert.equal(validateCityQuery('A').valid, false);

  // Extremely long input
  const tooLong = 'a'.repeat(INPUT_LIMITS.CITY_MAX + 5);
  assert.equal(validateCityQuery(tooLong).valid, false);

  // Special characters / unsafe HTML injection attempt
  assert.equal(validateCityQuery('<script>alert(1)</script>').valid, false);
  assert.equal(validateCityQuery('Delhi; DROP TABLE users;').valid, false);
});

test('validateManualAqi enforces integer US EPA AQI bounds (0-500) and allows blank/optional values', () => {
  assert.deepEqual(validateManualAqi(''), { valid: true, value: null });
  assert.deepEqual(validateManualAqi(null), { valid: true, value: null });
  assert.deepEqual(validateManualAqi(undefined), { valid: true, value: null });

  assert.deepEqual(validateManualAqi('0'), { valid: true, value: 0 });
  assert.deepEqual(validateManualAqi('185'), { valid: true, value: 185 });
  assert.deepEqual(validateManualAqi(500), { valid: true, value: 500 });

  // Outside acceptable bounds
  assert.equal(validateManualAqi(-1).valid, false);
  assert.equal(validateManualAqi(501).valid, false);
  assert.equal(validateManualAqi('999').valid, false);

  // Non-integer or invalid strings
  assert.equal(validateManualAqi('120.5').valid, false);
  assert.equal(validateManualAqi('abc').valid, false);
  assert.equal(validateManualAqi(Number.NaN).valid, false);
});

test('validateProfileInput accepts minimal required fields with optional fields omitted', () => {
  const result = validateProfileInput({
    city: 'Lahore',
    commuteMethod: 'public_transit',
    outdoorHabits: 'light_errands',
    mainConcern: 'winter_smog',
  });

  assert.equal(result.valid, true);
  assert.equal(result.data?.city, 'Lahore');
  assert.equal(result.data?.manualAqi, null);
  assert.equal(result.data?.householdInfo, undefined);
  assert.deepEqual(result.data?.indoorResources, []);
  assert.deepEqual(result.data?.sustainabilityGoals, []);
});

test('validateProfileInput rejects invalid enums, overlong household info, and sanitizes HTML tags', () => {
  const invalidEnum = validateProfileInput({
    city: 'Milan',
    commuteMethod: 'jetpack',
    outdoorHabits: 'invalid_habit',
    mainConcern: 'unknown_concern',
  });
  assert.equal(invalidEnum.valid, false);
  assert.ok(invalidEnum.errors.commuteMethod);
  assert.ok(invalidEnum.errors.outdoorHabits);
  assert.ok(invalidEnum.errors.mainConcern);

  const overlongHousehold = validateProfileInput({
    city: 'Milan',
    commuteMethod: 'car_solo',
    outdoorHabits: 'minimal',
    mainConcern: 'indoor_air',
    householdInfo: 'x'.repeat(INPUT_LIMITS.HOUSEHOLD_MAX + 10),
  });
  assert.equal(overlongHousehold.valid, false);
  assert.ok(overlongHousehold.errors.householdInfo);

  const withHtml = validateProfileInput({
    city: 'Salt Lake City',
    commuteMethod: 'mixed',
    outdoorHabits: 'school_dropoffs',
    mainConcern: 'children_elderly',
    householdInfo: '<b>Family</b> with <script>alert(1)</script> toddler',
  });
  assert.equal(withHtml.valid, true);
  assert.equal(withHtml.data?.householdInfo?.includes('<script>'), false);
  assert.equal(withHtml.data?.householdInfo?.includes('<b>'), false);
});

test('sanitizePlainText strips control characters and HTML tags cleanly', () => {
  const cleaned = sanitizePlainText('  Hello\u0000 <em>world</em>  <img src=x onerror=alert(1)> ', 50);
  assert.equal(cleaned, 'Hello world');
});
