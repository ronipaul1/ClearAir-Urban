import assert from 'node:assert/strict';
import test from 'node:test';
import {
  isRecord,
  parseAndValidateGuidancePlan,
  validateCityQuery,
  validateManualAqi,
  validateProfileInput,
} from '../shared/validation.ts';
import {
  type TransportModeId,
  validateCalculatorInput,
} from '../shared/impactCalculator.ts';

test('isRecord helper distinguishes plain objects from primitives, null, and arrays', () => {
  assert.equal(isRecord({}), true);
  assert.equal(isRecord({ a: 1 }), true);
  assert.equal(isRecord([]), false);
  assert.equal(isRecord(null), false);
  assert.equal(isRecord(undefined), false);
  assert.equal(isRecord('string'), false);
  assert.equal(isRecord(123), false);
  assert.equal(isRecord(true), false);
});

test('validateCityQuery edge cases: non-string, punctuation, length bounds', () => {
  assert.equal(validateCityQuery(null).valid, false);
  assert.equal(validateCityQuery(123).valid, false);
  assert.equal(validateCityQuery({}).valid, false);
  assert.equal(validateCityQuery('Salt Lake City (UT), USA').valid, true);
});

test('validateManualAqi edge cases: non-numeric strings, negative numbers, floats, blank strings', () => {
  assert.deepEqual(validateManualAqi('   '), { valid: true, value: null });
  assert.equal(validateManualAqi('abc').valid, false);
  assert.equal(validateManualAqi('-10').valid, false);
  assert.equal(validateManualAqi('15.5').valid, false);
  assert.equal(validateManualAqi(true).valid, false);
  assert.equal(validateManualAqi([]).valid, false);
});

test('validateProfileInput deep edge cases: array bounds, invalid types, deduplication', () => {
  // Non-object payload
  assert.equal(validateProfileInput(null).valid, false);
  assert.equal(validateProfileInput('not-an-object').valid, false);
  assert.equal(validateProfileInput([]).valid, false);

  // Array of indoor resources exceeding limit (>8 items)
  const excessiveResources = validateProfileInput({
    city: 'New Delhi',
    commuteMethod: 'public_transit',
    outdoorHabits: 'light_errands',
    mainConcern: 'winter_smog',
    indoorResources: [
      'hepa_purifier',
      'window_sealing',
      'exhaust_hood',
      'indoor_aqi_monitor',
      'n95_masks',
      'none_limited',
      'hepa_purifier',
      'window_sealing',
      'exhaust_hood',
      'indoor_aqi_monitor',
    ],
  });
  assert.equal(excessiveResources.valid, false);
  assert.ok(excessiveResources.errors.indoorResources);

  // Non-array indoor resources
  const nonArrayResources = validateProfileInput({
    city: 'New Delhi',
    commuteMethod: 'public_transit',
    outdoorHabits: 'light_errands',
    mainConcern: 'winter_smog',
    indoorResources: 'hepa_purifier',
  });
  assert.equal(nonArrayResources.valid, false);
  assert.ok(nonArrayResources.errors.indoorResources);

  // Array of sustainability goals exceeding limit (>8 items)
  const excessiveGoals = validateProfileInput({
    city: 'New Delhi',
    commuteMethod: 'public_transit',
    outdoorHabits: 'light_errands',
    mainConcern: 'winter_smog',
    sustainabilityGoals: [
      'cut_car_trips',
      'cleaner_heating_cooking',
      'energy_conservation',
      'community_carpool',
      'low_waste_habits',
      'cut_car_trips',
      'cleaner_heating_cooking',
      'energy_conservation',
      'community_carpool',
    ],
  });
  assert.equal(excessiveGoals.valid, false);
  assert.ok(excessiveGoals.errors.sustainabilityGoals);

  // Non-array sustainability goals
  const nonArrayGoals = validateProfileInput({
    city: 'New Delhi',
    commuteMethod: 'public_transit',
    outdoorHabits: 'light_errands',
    mainConcern: 'winter_smog',
    sustainabilityGoals: 'cut_car_trips',
  });
  assert.equal(nonArrayGoals.valid, false);
  assert.ok(nonArrayGoals.errors.sustainabilityGoals);

  // Invalid items inside arrays
  const invalidResourceItem = validateProfileInput({
    city: 'New Delhi',
    commuteMethod: 'public_transit',
    outdoorHabits: 'light_errands',
    mainConcern: 'winter_smog',
    indoorResources: ['invalid_resource_name'],
  });
  assert.equal(invalidResourceItem.valid, false);
  assert.ok(invalidResourceItem.errors.indoorResources);

  const invalidGoalItem = validateProfileInput({
    city: 'New Delhi',
    commuteMethod: 'public_transit',
    outdoorHabits: 'light_errands',
    mainConcern: 'winter_smog',
    sustainabilityGoals: ['invalid_goal_name'],
  });
  assert.equal(invalidGoalItem.valid, false);
  assert.ok(invalidGoalItem.errors.sustainabilityGoals);

  // Non-string household info
  const nonStringHousehold = validateProfileInput({
    city: 'New Delhi',
    commuteMethod: 'public_transit',
    outdoorHabits: 'light_errands',
    mainConcern: 'winter_smog',
    householdInfo: 12345,
  });
  assert.equal(nonStringHousehold.valid, false);
  assert.ok(nonStringHousehold.errors.householdInfo);

  // Deduplication of valid array items
  const duplicateItems = validateProfileInput({
    city: 'New Delhi',
    commuteMethod: 'public_transit',
    outdoorHabits: 'light_errands',
    mainConcern: 'winter_smog',
    indoorResources: ['hepa_purifier', 'hepa_purifier', 'n95_masks'],
    sustainabilityGoals: ['cut_car_trips', 'cut_car_trips'],
  });
  assert.equal(duplicateItems.valid, true);
  assert.deepEqual(duplicateItems.data?.indoorResources, ['hepa_purifier', 'n95_masks']);
  assert.deepEqual(duplicateItems.data?.sustainabilityGoals, ['cut_car_trips']);
});

test('parseAndValidateGuidancePlan deep: handles markdown fences, default limitations, invalid priority/urgency fallback, and structural flaws', () => {
  const baseValidPlan = {
    summary: 'Winter smog guidance overview.',
    pollution_context: 'Temperature inversion details.',
    morning_actions: [
      {
        title: 'Morning seal windows',
        action: 'Close drafts.',
        reason: 'Avoid fine dust.',
        impact: 'Protects lungs.',
        priority: 'UNKNOWN_PRIORITY', // Should fallback to 'medium'
        practicality: '',
        category: '',
      },
    ],
    midday_actions: [
      {
        title: 'Midday check',
        action: 'Ventilate if AQI allows.',
        reason: 'Air mixes.',
        impact: 'Reduces indoor VOCs.',
        priority: 'low',
      },
    ],
    evening_actions: [
      {
        title: 'Evening routine',
        action: 'Turn on HEPA.',
        reason: 'Prepares bedroom.',
        impact: 'Clean air.',
        priority: 'high',
      },
    ],
    indoor_air_quality: [
      {
        title: 'Indoor filtration',
        action: 'Run purifier.',
        reason: 'Captures dust.',
        impact: 'Cleaner air.',
        priority: 'high',
      },
    ],
    sustainable_alternatives: [
      {
        title: 'Metro transit',
        action: 'Ride train.',
        reason: 'Less emissions.',
        impact: 'Clean transit.',
        priority: 'medium',
      },
    ],
    environmental_impact: [
      {
        title: 'Avoiding solo trips',
        why_it_matters: 'Cuts particulates.',
        emission_mechanism: 'Avoids cold engine burn.',
        exposure_benefit: 'Less road smog.',
        resource_savings: 'Saves fuel.',
        alternative_comparison: 'Transit is cleaner.',
      },
    ],
    safety_notes: [
      {
        title: 'Medical advisory',
        audience: 'Elderly',
        guidance: 'Consult physician for breathing difficulty.',
        urgency: 'UNKNOWN_URGENCY', // Should fallback to 'advisory'
      },
    ],
    data_limitations: [], // Empty limitations -> should inject default limitation
  };

  // 1. Wrapped in markdown ```json code block
  const markdownWrapped = `\`\`\`json\n${JSON.stringify(baseValidPlan)}\n\`\`\``;
  const parsedMd = parseAndValidateGuidancePlan(markdownWrapped);
  assert.equal(parsedMd.valid, true);
  assert.ok(parsedMd.plan);
  // Priority fell back to medium
  assert.equal(parsedMd.plan.morning_actions[0]?.priority, 'medium');
  // Urgency fell back to advisory
  assert.equal(parsedMd.plan.safety_notes[0]?.urgency, 'advisory');
  // Injected default limitations
  assert.ok(parsedMd.plan.data_limitations.length > 0);

  // 2. Missing title in recommendation item
  const badRec = JSON.parse(JSON.stringify(baseValidPlan));
  badRec.morning_actions[0].title = '';
  assert.equal(parseAndValidateGuidancePlan(JSON.stringify(badRec)).valid, false);

  // 3. Missing reason in impact item
  const badImpact = JSON.parse(JSON.stringify(baseValidPlan));
  badImpact.environmental_impact[0].why_it_matters = '';
  assert.equal(parseAndValidateGuidancePlan(JSON.stringify(badImpact)).valid, false);

  // 4. Missing guidance in safety item
  const badSafety = JSON.parse(JSON.stringify(baseValidPlan));
  badSafety.safety_notes[0].guidance = '';
  assert.equal(parseAndValidateGuidancePlan(JSON.stringify(badSafety)).valid, false);

  // 5. Array containing non-object
  const nonObjectRec = JSON.parse(JSON.stringify(baseValidPlan));
  nonObjectRec.morning_actions = ['not an object'];
  assert.equal(parseAndValidateGuidancePlan(JSON.stringify(nonObjectRec)).valid, false);

  // 6. environmental_impact containing non-object
  const nonObjectImpact = JSON.parse(JSON.stringify(baseValidPlan));
  nonObjectImpact.environmental_impact = ['not an object'];
  assert.equal(parseAndValidateGuidancePlan(JSON.stringify(nonObjectImpact)).valid, false);

  // 7. safety_notes empty or non-array or containing non-object
  const emptySafety = JSON.parse(JSON.stringify(baseValidPlan));
  emptySafety.safety_notes = [];
  assert.equal(parseAndValidateGuidancePlan(JSON.stringify(emptySafety)).valid, false);

  const nonObjectSafety = JSON.parse(JSON.stringify(baseValidPlan));
  nonObjectSafety.safety_notes = ['not an object'];
  assert.equal(parseAndValidateGuidancePlan(JSON.stringify(nonObjectSafety)).valid, false);
});

test('validateCalculatorInput: rejects invalid transportation modes', () => {
  const invalidModes = validateCalculatorInput({
    currentMode: 'rocket' as unknown as TransportModeId,
    alternativeMode: 'teleport' as unknown as TransportModeId,
    distanceKm: 10,
    tripsPerWeek: 5,
    currentOccupancy: 1,
    alternativeOccupancy: 1,
  });
  assert.equal(invalidModes.valid, false);
  assert.ok(invalidModes.errors.modes);
});
