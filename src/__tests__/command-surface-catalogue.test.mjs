/**
 * p9-foundation-ui-r3-09 — PASS 2/3 EXPAND (GAP-24): command surface label catalogue.
 *
 * The composite renderer in `@ottili/foundation-ui/command-surface` resolves every visible
 * string through a product-supplied `translate`, keyed by `LABEL_KEYS` in
 * `command-surface.ts`. For DE/EN to work, every one of those keys must exist in BOTH the EN
 * and the DE catalogue in `@ottili/foundation-design/messages`, and the two key sets must stay
 * identical — a key in only one locale is a runtime blank label (ch. 57: no visible string
 * outside the catalogue).
 *
 * Written first, expected to fail until the keys are added to both catalogues.
 */
import { test } from 'node:test';
import assert from 'node:assert';
import { CATALOGUES } from '../../dist/messages.js';

const LABEL_KEYS = [
  'foundation.command_surface.label',
  'foundation.command_surface.consent_required',
  'foundation.command_surface.consent.approve',
  'foundation.command_surface.consent.withdraw',
  'foundation.command_surface.consent.pending',
  'foundation.command_surface.consent.granted',
  'foundation.command_surface.consent.denied',
  'foundation.command_surface.run',
  'foundation.command_surface.blocked',
  'foundation.command_surface.empty',
];

// The blocked-state vocabulary splits in two, and the split is the point (ch. 42, presentState):
// identifier-bearing blocked states carry a `safe_detail` catalogue key the renderer shows
// instead of the raw permission/entitlement/approval id, because leaking that id to an
// unauthorised actor reveals the shape of the authorisation model. States with no identifier
// to hide (rate_limited, offline, maintenance, read_only, ready, loading, empty, partial,
// stale) leave `safeDetail` null and present the title instead — asserting a `safe_detail`
// key for those states would be asserting a contract the design layer deliberately does not
// publish. Both halves are asserted below.
const IDENTIFIER_STATES = [
  'permission_denied',
  'entitlement_locked',
  'approval_pending',
  'failed',
  'degraded',
  'contract_mismatch',
  'conflict',
];
const TITLE_STATES = [
  'rate_limited',
  'offline',
  'maintenance',
  'read_only',
  'ready',
  'loading',
  'empty',
  'partial',
  'stale',
];

test('command surface label catalogue (GAP-24)', async (t) => {
  await t.test('every command-surface label key exists in EN', () => {
    const en = CATALOGUES.en;
    for (const key of LABEL_KEYS) {
      assert.ok(en[key], `EN missing ${key}`);
    }
  });

  await t.test('every command-surface label key exists in DE', () => {
    const de = CATALOGUES.de;
    for (const key of LABEL_KEYS) {
      assert.ok(de[key], `DE missing ${key}`);
    }
  });

  await t.test('identifier-bearing blocked states carry a safe_detail in both EN and DE', () => {
    const en = CATALOGUES.en;
    const de = CATALOGUES.de;
    for (const state of IDENTIFIER_STATES) {
      assert.ok(en[`foundation.state.${state}.safe_detail`], `EN missing state ${state}.safe_detail`);
      assert.ok(de[`foundation.state.${state}.safe_detail`], `DE missing state ${state}.safe_detail`);
    }
  });

  await t.test('states with no identifier to hide publish a title, not a safe_detail', () => {
    const en = CATALOGUES.en;
    const de = CATALOGUES.de;
    for (const state of TITLE_STATES) {
      assert.ok(en[`foundation.state.${state}.title`], `EN missing state ${state}.title`);
      assert.ok(de[`foundation.state.${state}.title`], `DE missing state ${state}.title`);
      assert.ok(
        en[`foundation.state.${state}.safe_detail`] === undefined,
        `EN should not publish ${state}.safe_detail (no identifier to hide)`,
      );
      assert.ok(
        de[`foundation.state.${state}.safe_detail`] === undefined,
        `DE should not publish ${state}.safe_detail (no identifier to hide)`,
      );
    }
  });

  await t.test('EN and DE key sets are identical (no locale drift)', () => {
    const enKeys = new Set(Object.keys(CATALOGUES.en));
    const deKeys = new Set(Object.keys(CATALOGUES.de));
    const onlyEn = [...enKeys].filter((k) => !deKeys.has(k));
    const onlyDe = [...deKeys].filter((k) => !enKeys.has(k));
    assert.deepEqual(onlyEn, [], `keys only in EN: ${onlyEn.join(', ')}`);
    assert.deepEqual(onlyDe, [], `keys only in DE: ${onlyDe.join(', ')}`);
  });
});
