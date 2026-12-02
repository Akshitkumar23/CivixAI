import test from 'node:test';
import assert from 'node:assert/strict';
import {
  containsProhibitedFlowClaim,
  FLOW_INPUT_ROUTES,
  FLOW_PRIMARY_SETUP_STEPS,
  FLOW_TRANSPARENCY_NOTICE,
  getFlowInputRoute,
} from '../src/lib/flow-first';

test('Wispr Flow is the primary declared input route with accessible fallbacks', () => {
  const primary = FLOW_INPUT_ROUTES.filter((route) => route.isPrimary);
  const fallbacks = FLOW_INPUT_ROUTES.filter((route) => route.isAccessibilityFallback);

  assert.deepEqual(primary.map((route) => route.id), ['wispr_flow']);
  assert.deepEqual(fallbacks.map((route) => route.id), ['browser_voice', 'keyboard']);
  assert.equal(getFlowInputRoute('wispr_flow').label, 'Dictate with Wispr Flow');
  assert.ok(FLOW_PRIMARY_SETUP_STEPS.some((step) => /cursor.*CivixAI/i.test(step)));
  assert.match(FLOW_TRANSPARENCY_NOTICE, /cannot detect/i);
});

test('Flow-first copy never makes unverifiable or mandatory claims', () => {
  const policyCopy = [
    ...FLOW_PRIMARY_SETUP_STEPS,
    ...FLOW_INPUT_ROUTES.flatMap((route) => [route.label, route.description]),
    FLOW_TRANSPARENCY_NOTICE,
  ].join(' ');

  assert.equal(containsProhibitedFlowClaim(policyCopy), false);
  assert.equal(containsProhibitedFlowClaim('Wispr Flow is verified for this device.'), true);
  assert.equal(containsProhibitedFlowClaim('Wispr Flow is connected.'), true);
  assert.equal(containsProhibitedFlowClaim('Wispr Flow is mandatory to continue.'), true);
  assert.equal(containsProhibitedFlowClaim('You must install Wispr Flow.'), true);
});
