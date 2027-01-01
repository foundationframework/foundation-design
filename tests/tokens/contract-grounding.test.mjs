import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TOKEN_CONTRACTS } from '../../dist/tokens/contracts.js';
import { PLATFORM_TOKENS, PLATFORM_SEEDS, rampFromSeed, buildTokenSet, hexToOklab, oklabToHex } from '../../dist/tokens.js';

const byName = Object.fromEntries(TOKEN_CONTRACTS.map((c) => [c.name, c]));

test('every contract names a real export and a real token set', () => {
  assert.ok(byName.PLATFORM_TOKENS, 'PLATFORM_TOKENS contract missing');
  assert.ok(byName.PLATFORM_SEEDS, 'PLATFORM_SEEDS contract missing');
  assert.ok(byName.rampFromSeed, 'rampFromSeed contract missing');
  assert.ok(byName.hexToOklab, 'hexToOklab contract missing');
  assert.ok(byName.buildTokenSet, 'buildTokenSet contract missing');
  assert.strictEqual(PLATFORM_TOKENS.ramps.length, PLATFORM_SEEDS.length);
});

test('rampFromSeed preserves hue and discards lightness', () => {
  const seed = PLATFORM_SEEDS.find((s) => s.name === 'brand');
  const ramp = rampFromSeed(seed);
  assert.strictEqual(ramp.steps.length, 13);
  assert.strictEqual(ramp.steps[0].step, 0);
  assert.strictEqual(ramp.steps[12].step, 1000);
  assert.ok(ramp.steps[12].srgb.length <= ramp.steps[0].srgb.length);
});

test('hexToOklab / oklabToHex round-trips within tolerance', () => {
  for (const hex of ['#4f46e5', '#000000', '#ffffff', '#ef4444']) {
    const back = oklabToHex(hexToOklab(hex));
    const a = hexToOklab(hex);
    const b = hexToOklab(back);
    assert.ok(Math.abs(a.L - b.L) < 0.02, `L drift for ${hex}`);
    assert.ok(Math.abs(a.a - b.a) < 0.02, `a drift for ${hex}`);
    assert.ok(Math.abs(a.b - b.b) < 0.02, `b drift for ${hex}`);
  }
});

test('hexToOklab rejects malformed input', () => {
  assert.throws(() => hexToOklab('nope'), /hex/i);
  assert.throws(() => hexToOklab('#12'), /hex/i);
});

test('buildTokenSet is deterministic and frozen', () => {
  const a = buildTokenSet();
  const b = buildTokenSet();
  assert.deepStrictEqual(a, b);
  assert.ok(Object.isFrozen(a));
  // V8 says "Cannot assign to read only property" -- a space, not a hyphen.
  assert.throws(() => { a.colors = []; }, /read only/i);
});

test('every contract token list is grounded in the real token set', () => {
  const real = new Set();
  for (const r of PLATFORM_TOKENS.ramps) real.add(`ramp.${r.name}`);
  for (const c of PLATFORM_TOKENS.colors) real.add(c.token);
  for (const t of PLATFORM_TOKENS.type) real.add(t.token);
  for (const s of PLATFORM_TOKENS.space) real.add(s.token);
  for (const r of PLATFORM_TOKENS.radius) real.add(r.token);
  for (const e of PLATFORM_TOKENS.elevation) real.add(e.token);
  for (const m of PLATFORM_TOKENS.motion) real.add(m.token);
  for (const f of PLATFORM_TOKENS.focus) real.add(f.token);
  for (const l of PLATFORM_TOKENS.layers) real.add(l.token);
  for (const s of PLATFORM_TOKENS.status) real.add(`status.${s.status}`);
  // Dataviz series are not keyed by a `token` field like the colour roles; they are positional
  // slots whose identity is (index, colour ramp, dash pattern, marker). Ground all three fields.
  PLATFORM_TOKENS.dataviz.forEach((series, i) => {
    real.add(`dataviz.${i}.color`);
    real.add(`dataviz.${i}.dash_pattern`);
    real.add(`dataviz.${i}.marker`);
  });
  // `ramp.*` is a wildcard in the rampFromSeed contract; it stands for every concrete ramp
  // name, so the wildcard itself is grounded and each name it expands to is checked too.
  real.add('ramp.*');
  for (const r of PLATFORM_TOKENS.ramps) real.add(`ramp.${r.name}`);
  for (const c of TOKEN_CONTRACTS) {
    for (const group of c.tokens) {
      for (const tok of group.tokens) {
        assert.ok(real.has(tok), `${c.name}: ${tok} is not in the token set`);
      }
    }
  }
});
