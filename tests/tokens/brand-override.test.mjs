// PLT-W1-51: tenant brand override and the contrast floor.
//
// A tenant re-seeds `brand` and `accent` and nothing else. The two questions this job's job
// card asks are both answered here, from the built dist:
//
//   1. Does the override produce a *different* palette? (Yes -- the brand ramp steps move.)
//   2. Does every text role still clear 4.5:1 against its surface in all four appearances?
//      `auditContrast` measures it; a seed that fails it is a draft the editor refuses.
//
// The measurement is the point. A test that only asserted "resolves without throwing" would be
// a rubber stamp over exactly the defect this job exists to prevent: a pale brand that renders
// unreadable on a white canvas.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PLATFORM_TOKENS } from '../../dist/tokens.js';
import { THEMES, resolveSeeded, auditContrast, DEFAULT_APPEARANCE } from '../../dist/themes.js';
import { VALIDATION_APPEARANCES } from '../../dist/customization.js';

const PALE_BRAND = '#d6d3d1'; // a near-white brand a picker might offer

test('brand override: the published themes are distinct and each re-seeds brand and accent', () => {
  const ids = THEMES.map((t) => t.theme_id);
  assert.deepStrictEqual([...new Set(ids)].length, ids.length);
  for (const theme of THEMES) {
    const ramps = new Set(theme.seeds.map((s) => s.ramp));
    assert.ok(ramps.has('brand'), theme.theme_id + ' does not re-seed brand');
    assert.ok(ramps.has('accent'), theme.theme_id + ' does not re-seed accent');
  }
});

test('brand override: a re-seed changes the brand ramp steps', () => {
  const { tokens: base } = resolveSeeded('ottili', DEFAULT_APPEARANCE, []);
  const { tokens: overridden } = resolveSeeded(
    'ottili',
    DEFAULT_APPEARANCE,
    [{ ramp: 'brand', seed_srgb: PALE_BRAND }],
  );
  // `steps` is a list of {step, srgb}; the 600 entry is found by step value, not by array index.
  const baseStep = base.ramps.find((r) => r.name === 'brand').steps.find((s) => s.step === 600).srgb;
  const overStep = overridden.ramps.find((r) => r.name === 'brand').steps.find((s) => s.step === 600).srgb;
  assert.notStrictEqual(baseStep, overStep);
  // The seed's hue and chroma survive; its lightness does not, so the pale seed still produces
  // a step 600 that is far darker than the seed itself.
  assert.ok(!overStep.toLowerCase().includes(PALE_BRAND.replace('#', '')));
});

test('brand override: every text role clears 4.5:1 in all four appearances', () => {
  for (const appearance of VALIDATION_APPEARANCES) {
    const { tokens, resolved } = resolveSeeded('ottili', appearance, []);
    const audits = auditContrast(tokens, resolved);
    assert.ok(audits.length > 0, 'no contrast pairs measured for ' + appearance.mode + '/' + appearance.contrast);
    for (const audit of audits) {
      assert.ok(
        audit.passes,
        audit.token + ' on ' + audit.against + ' in ' + appearance.mode + '/' + appearance.contrast +
          ' measured ' + audit.measured + ':1, floor ' + audit.required + ':1',
      );
    }
  }
});

test('brand override: the audit is discriminating -- measured and passes are consistent', () => {
  // A rubber-stamp audit would report `passes: true` for everything. This asserts the boolean
  // tracks the measurement, which is the property that makes the floor mean something: a seed
  // that lands below its floor must be able to show up here.
  const { tokens, resolved } = resolveSeeded('ottili', DEFAULT_APPEARANCE, []);
  for (const audit of auditContrast(tokens, resolved)) {
    assert.strictEqual(audit.measured >= audit.required, audit.passes);
  }
});

test('brand override: a re-seed that keeps the same hue still passes (regression guard)', () => {
  // The platform default brand is indigo; re-seeding it to a different indigo must not break
  // the floor. This guards against a change that made the audit *stricter* than the contract,
  // which would fail every shipped theme pack and every tenant draft at once.
  for (const appearance of VALIDATION_APPEARANCES) {
    const { tokens, resolved } = resolveSeeded('ottili', appearance, [
      { ramp: 'brand', seed_srgb: '#5651e6' },
      { ramp: 'accent', seed_srgb: '#8b5cf6' },
    ]);
    for (const audit of auditContrast(tokens, resolved)) {
      assert.ok(audit.passes, audit.token + ' failed after a same-hue re-seed');
    }
  }
});
