import assert from 'node:assert/strict';
import test from 'node:test';
import { parseAndValidateGuidancePlan } from '../shared/validation.ts';

function buildValidPlanJson() {
  const sampleRec = {
    title: 'Keep windows closed during morning inversion',
    action: 'Seal bedroom and living room windows until local AQI drops below 100.',
    reason: 'Winter temperature inversions trap fine PM2.5 close to street level in early mornings.',
    impact: 'Reduces indoor entry of outdoor combustion smoke and road dust.',
    priority: 'high',
    practicality: 'No cost · Immediate',
    category: 'Ventilation',
    limitations: 'Use kitchen range hood during cooking so indoor pollutants do not accumulate.',
  };

  return JSON.stringify({
    summary: 'Severe winter smog conditions require prioritizing indoor clean-air zones and enclosed transit.',
    pollution_context: 'Elevated PM2.5 levels reflect winter heating and calm wind conditions.',
    morning_actions: [sampleRec],
    midday_actions: [{ ...sampleRec, title: 'Batch errands during midday window', priority: 'medium' }],
    evening_actions: [{ ...sampleRec, title: 'Run HEPA purifier before bedtime', priority: 'high' }],
    indoor_air_quality: [sampleRec],
    sustainable_alternatives: [
      { ...sampleRec, title: 'Use enclosed metro instead of solo driving', category: 'Commute' },
    ],
    environmental_impact: [
      {
        title: 'Consolidating solo winter vehicle trips',
        why_it_matters: 'Cold-start engines emit elevated fine particulates and NO2 during winter.',
        emission_mechanism: 'Fewer cold starts directly reduces tailpipe particulate and nitrogen oxide output.',
        exposure_benefit: 'Spends less time idling in congested street-level smog corridors.',
        resource_savings: 'Reduces household fuel consumption over repeated errands.',
        alternative_comparison: 'Combining three errands into one loop avoids repeated cold-engine emissions.',
      },
    ],
    safety_notes: [
      {
        title: 'Protect children and older adults indoors',
        audience: 'Children & Older Adults',
        guidance: 'Move outdoor play indoors and consult a clinician promptly for wheezing or shortness of breath.',
        urgency: 'caution',
      },
    ],
    data_limitations: [
      'Modelled regional AQI may differ from hyper-local street monitors.',
    ],
  });
}

test('parseAndValidateGuidancePlan validates complete structured JSON cleanly', () => {
  const result = parseAndValidateGuidancePlan(buildValidPlanJson());
  assert.equal(result.valid, true);
  assert.ok(result.plan);
  assert.equal(result.plan.morning_actions.length, 1);
  assert.equal(result.plan?.morning_actions[0]?.id, 'morning-1');
  assert.equal(result.plan?.environmental_impact.length, 1);
  assert.equal(result.plan?.safety_notes.length, 1);
});

test('parseAndValidateGuidancePlan safely rejects empty, malformed JSON, and missing fields', () => {
  assert.equal(parseAndValidateGuidancePlan('').valid, false);
  assert.equal(parseAndValidateGuidancePlan('   ').valid, false);
  assert.equal(parseAndValidateGuidancePlan('{not valid json').valid, false);
  assert.equal(parseAndValidateGuidancePlan('[]').valid, false);

  const missingMorning = JSON.parse(buildValidPlanJson());
  delete missingMorning.morning_actions;
  assert.equal(parseAndValidateGuidancePlan(JSON.stringify(missingMorning)).valid, false);

  const missingSummary = JSON.parse(buildValidPlanJson());
  missingSummary.summary = '';
  assert.equal(parseAndValidateGuidancePlan(JSON.stringify(missingSummary)).valid, false);
});

test('parseAndValidateGuidancePlan strips unsafe HTML from AI output fields', () => {
  const payload = JSON.parse(buildValidPlanJson());
  payload.summary = '<script>alert("xss")</script>Stay indoors during peak winter smog.';
  payload.morning_actions[0].action = '<img src=x onerror=alert(1)>Close exterior drafts.';

  const result = parseAndValidateGuidancePlan(JSON.stringify(payload));
  assert.equal(result.valid, true);
  assert.equal(result.plan?.summary.includes('<script>'), false);
  assert.equal(result.plan?.morning_actions[0]?.action.includes('<img'), false);
});
