// p9-foundation-ui-r3-05: blocked-state text safety.
// Blocked/denied states must never leak permission or capability names; configurable safe
// messages must be used instead of raw internal identifiers in the rendered output.
import { test } from 'node:test';
import assert from 'node:assert';
import { presentState } from '../../dist/states.js';
import { CATALOGUES, CATALOGUE_LOCALES } from '../../dist/messages.js';

const LEAK_PATTERNS = [
  /^capability_id$/i,
  /^approval_id$/i,
  /^service_id$/i,
  /^request_id$/i,
  /^expected_revision$/i,
  /^actual_revision$/i,
  /^reason$/i,
];

function looksLikeInternalIdentifier(value) {
  return LEAK_PATTERNS.some((p) => p.test(value));
}

test('blocked-state text safety: every blocked state has a safeDetail key', () => {
  const cases = [
    ['permission_denied', { state: 'permission_denied', reason_key: 'foundation.state.permission_denied.body' }],
    ['entitlement_locked', { state: 'entitlement_locked', capability_id: 'capability:files.read' }],
    ['approval_pending', { state: 'approval_pending', approval_id: 'approval-12345' }],
    ['degraded', { state: 'degraded', service_id: 'platform.search', retryable: true }],
    ['contract_mismatch', { state: 'contract_mismatch', reason: 'revision_mismatch' }],
    ['conflict', { state: 'conflict', expected_revision: 'rev-a', actual_revision: 'rev-b' }],
    ['failed', { state: 'failed', request_id: 'req-9f3', retryable: false }],
  ];

  for (const [name, state] of cases) {
    const p = presentState(state);
    assert.strictEqual(p.state, name);
    if (p.detail !== null) {
      assert.strictEqual(looksLikeInternalIdentifier(p.detail), false, `detail leaks identifier for ${name}: ${p.detail}`);
    }
    assert.strictEqual(typeof p.safeDetail, 'string');
    assert.ok(p.safeDetail.length > 0);
    for (const locale of CATALOGUE_LOCALES) {
      const cat = CATALOGUES[locale];
      assert.ok(cat[p.safeDetail] !== undefined, `safeDetail key ${p.safeDetail} missing in ${locale}`);
    }
  }
});

test('blocked-state text safety: safeDetail resolves to a human-readable message, not an identifier', () => {
  const p = presentState({ state: 'entitlement_locked', capability_id: 'capability:files.read' });
  const en = CATALOGUES.en[p.safeDetail] ?? '';
  const de = CATALOGUES.de[p.safeDetail] ?? '';
  assert.ok(en.length > 0);
  assert.ok(de.length > 0);
  assert.ok(!en.includes('capability:files.read'));
  assert.ok(!de.includes('capability:files.read'));
});

test('blocked-state text safety: safeDetail is stable across calls (frozen, deterministic)', () => {
  const a = presentState({ state: 'entitlement_locked', capability_id: 'x' });
  const b = presentState({ state: 'entitlement_locked', capability_id: 'y' });
  assert.strictEqual(a.safeDetail, b.safeDetail);
});

test('blocked-state text safety: safeDetail is null for non-blocked states', () => {
  const valid = { ready: {}, loading: {}, empty: {}, partial: { missing: [] }, stale: { as_of: '2026-01-01' }, offline: {}, read_only: { reason_key: 'x' }, rate_limited: { retry_after_seconds: 30 }, maintenance: {} };
  for (const [name, extra] of Object.entries(valid)) {
    const p = presentState({ state: name, ...extra });
    assert.strictEqual(p.safeDetail, null, `state ${name} should have null safeDetail`);
  }
});
