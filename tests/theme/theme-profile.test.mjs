// The theme profile: read, serialise, layer, resolve, audit.
//
// The profile is the value a product's look is stored as, so the tests that matter are the ones
// about what happens to a *stored* value: an unreadable one must not break the product that reads
// it, a hostile one must not be applied, and a round trip must not drift.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  DEFAULT_THEME_PROFILE,
  DEFAULT_THEME_KNOBS,
  INHERIT_VALUE,
  THEME_PROFILE_SCHEMA,
  THEME_PROFILE_SETTING,
  THEME_SETS,
  auditThemeProfile,
  readThemeProfile,
  resolveThemeLayers,
  resolveThemeProfile,
  serializeThemeProfile,
  themeProfileFailureCount,
  themeProfilesEqual,
} from '../../dist/index.js';

const profile = (patch = {}) =>
  Object.freeze({
    ...DEFAULT_THEME_PROFILE,
    ...patch,
    knobs: Object.freeze({ ...DEFAULT_THEME_PROFILE.knobs, ...(patch.knobs ?? {}) }),
  });

test('the default profile reads back from its own serialisation, byte for byte', () => {
  const stored = serializeThemeProfile(DEFAULT_THEME_PROFILE);
  const reading = readThemeProfile(stored);
  assert.equal(reading.kind, 'profile');
  assert.deepEqual(reading.findings, []);
  assert.equal(serializeThemeProfile(reading.profile), stored);
  assert.ok(themeProfilesEqual(reading.profile, DEFAULT_THEME_PROFILE));
});

test('every published set and a custom accent survive a round trip', () => {
  for (const set of THEME_SETS) {
    const original = profile({
      set: set.id,
      mode: 'dark',
      knobs: { ...set.knobs, accent: '#0f766e', logo: { src: 'https://example.com/logo.svg', alt: 'Acme' } },
    });
    const reading = readThemeProfile(serializeThemeProfile(original));
    assert.equal(reading.kind, 'profile', set.id);
    assert.deepEqual(reading.findings, [], set.id);
    assert.ok(themeProfilesEqual(reading.profile, original), set.id);
  }
});

test('a layer that sets nothing, or holds nothing readable, is inherit', () => {
  for (const value of [null, undefined, '', '   ', INHERIT_VALUE]) {
    assert.equal(readThemeProfile(value).kind, 'inherit');
    assert.deepEqual(readThemeProfile(value).findings, []);
  }
  const broken = readThemeProfile('{not json');
  assert.equal(broken.kind, 'inherit');
  assert.deepEqual(broken.findings, [{ code: 'not_json', field: '' }]);
  assert.equal(readThemeProfile('[]').kind, 'inherit');
  assert.equal(readThemeProfile('42').kind, 'inherit');
  assert.deepEqual(readThemeProfile({ schema: 'other/v9' }).findings, [
    { code: 'wrong_schema', field: 'schema' },
  ]);
});

test('an unreadable override still hands back a usable profile', () => {
  // A caller that forgot to look at `kind` must still get something it can apply.
  const reading = readThemeProfile('garbage');
  assert.equal(reading.profile, DEFAULT_THEME_PROFILE);
});

test('hostile or invalid parts are reported and not applied; the good parts are kept', () => {
  const reading = readThemeProfile({
    schema: THEME_PROFILE_SCHEMA,
    set: 'does-not-exist',
    mode: 'neon',
    knobs: {
      accent: 'javascript:alert(1)',
      radius: 'round',
      logo: { src: 'data:image/svg+xml;base64,PHN2Zz4=', alt: 'x' },
      sidebar: 'ink',
      surprise: true,
    },
  });
  assert.equal(reading.kind, 'profile');
  const codes = reading.findings.map((finding) => `${finding.code}:${finding.field}`).sort();
  assert.deepEqual(codes, [
    'invalid_mode:mode',
    'invalid_value:knobs.accent',
    'invalid_value:knobs.logo',
    'unknown_knob:knobs.surprise',
    'unknown_set:set',
  ]);
  assert.equal(reading.profile.set, DEFAULT_THEME_PROFILE.set);
  assert.equal(reading.profile.mode, DEFAULT_THEME_PROFILE.mode);
  assert.equal(reading.profile.knobs.accent, null);
  assert.equal(reading.profile.knobs.logo, null);
  assert.equal(reading.profile.knobs.radius, 'round');
  assert.equal(reading.profile.knobs.sidebar, 'ink');
});

test('knobs missing from a stored document fall back to the set defaults, not to the platform', () => {
  const classic = THEME_SETS.find((set) => set.id === 'classic-saas');
  const reading = readThemeProfile({ schema: THEME_PROFILE_SCHEMA, set: 'classic-saas', mode: 'light', knobs: {} });
  assert.equal(reading.profile.knobs.radius, classic.knobs.radius);
  assert.equal(reading.profile.knobs.font, classic.knobs.font);
});

test('layers: the most specific profile wins whole, inherit falls through', () => {
  const company = readThemeProfile(serializeThemeProfile(profile({ set: 'ottili-paper' })));
  const product = readThemeProfile(serializeThemeProfile(profile({ set: 'classic-saas' })));
  const none = readThemeProfile('');

  const own = resolveThemeLayers([product, company]);
  assert.equal(own.profile.set, 'classic-saas');
  assert.equal(own.source, 0);

  const inherited = resolveThemeLayers([none, company]);
  assert.equal(inherited.profile.set, 'ottili-paper');
  assert.equal(inherited.source, 1);

  const nothing = resolveThemeLayers([none, none]);
  assert.equal(nothing.profile, DEFAULT_THEME_PROFILE);
  assert.equal(nothing.source, -1);
});

test('resolve: attributes carry the set, the knobs and the effective appearance', () => {
  // A profile carries every knob explicitly; the editor copies a set's defaults in when the set is
  // chosen, so this profile is what choosing Ottili Ink and then rounding the corners stores.
  const ink = THEME_SETS.find((set) => set.id === 'ottili-ink');
  const resolved = resolveThemeProfile(
    profile({ set: 'ottili-ink', mode: 'dark', knobs: { ...ink.knobs, radius: 'round', density: 'compact' } }),
  );
  assert.equal(resolved.attributes['data-ottili-theme'], 'ottili');
  assert.equal(resolved.attributes['data-ottili-set'], 'ottili-ink');
  assert.equal(resolved.attributes['data-ottili-mode'], 'dark');
  assert.equal(resolved.attributes['data-ottili-density'], 'compact');
  assert.equal(resolved.attributes['data-ottili-radius'], 'round');
  assert.equal(resolved.attributes['data-ottili-sidebar'], 'ink');
  assert.equal(resolved.attributes['data-ottili-contrast'], 'standard');
  assert.equal(resolved.attributes['data-ottili-motion'], 'full');
});

test('resolve: system mode follows the system, and a person beats the brand default', () => {
  const system = profile({ mode: 'system' });
  assert.equal(resolveThemeProfile(system, { systemMode: 'dark' }).appearance.mode, 'dark');
  assert.equal(resolveThemeProfile(system, { systemMode: 'light' }).appearance.mode, 'light');
  assert.equal(resolveThemeProfile(system).appearance.mode, 'light');

  const lightBrand = profile({ mode: 'light' });
  assert.equal(
    resolveThemeProfile(lightBrand, { person: { mode: 'dark' } }).appearance.mode,
    'dark',
  );
  // A person's higher contrast and reduced motion are never lowered by a brand.
  const strict = resolveThemeProfile(lightBrand, { person: { contrast: 'high', reducedMotion: true } });
  assert.equal(strict.attributes['data-ottili-contrast'], 'high');
  assert.equal(strict.attributes['data-ottili-motion'], 'reduced');
});

test('resolve: a set that pins a mode keeps it over the profile and over the person', () => {
  const dark = profile({ set: 'ottili-dark', mode: 'light' });
  assert.equal(resolveThemeProfile(dark, { person: { mode: 'light' } }).appearance.mode, 'dark');
});

test('resolve: an accent becomes custom properties; no accent writes none', () => {
  assert.deepEqual(resolveThemeProfile(DEFAULT_THEME_PROFILE).properties, {});
  const branded = resolveThemeProfile(profile({ knobs: { accent: '#0f766e' } }));
  const names = Object.keys(branded.properties);
  assert.ok(names.length > 0);
  assert.ok(names.every((name) => name.startsWith('--ottili-color-')));
  assert.ok(Object.values(branded.properties).every((value) => typeof value === 'string' && value.length > 0));
});

test('audit: every published set passes the contrast floor with and without a brand accent', () => {
  for (const set of THEME_SETS) {
    assert.equal(themeProfileFailureCount(profile({ set: set.id, knobs: set.knobs })), 0, set.id);
    assert.equal(
      themeProfileFailureCount(profile({ set: set.id, knobs: { ...set.knobs, accent: '#0f766e' } })),
      0,
      `${set.id} with accent`,
    );
  }
});

test('audit: a very pale accent is corrected by the token graph, not shipped unreadable', () => {
  // The accent goes through the same auto-correction a re-seeded brand gets, so a pale colour
  // must never produce a failing pair. If it ever does, publication has to be refused.
  const pale = profile({ knobs: { accent: '#fffde7' } });
  assert.equal(themeProfileFailureCount(pale), auditThemeProfile(pale).reduce((n, a) => n + a.failures.length, 0));
  assert.equal(themeProfileFailureCount(pale), 0);
});

test('the settings descriptor names a key the settings service accepts', () => {
  // KEY_PATTERN in the gateway: ^[a-z][a-z0-9-]*(\.[a-z][a-z0-9_-]*){1,5}$
  assert.match(THEME_PROFILE_SETTING.key, /^[a-z][a-z0-9-]*(\.[a-z][a-z0-9_-]*){1,5}$/);
  assert.match(THEME_PROFILE_SETTING.owner, /^[a-z][a-z0-9]*(\.[a-z0-9-]+)*$/);
  assert.deepEqual([...THEME_PROFILE_SETTING.writable_scopes].sort(), ['company', 'product']);
  // A fully populated profile fits the bound with room to spare.
  const heavy = profile({
    knobs: {
      accent: '#0f766e',
      logo: { src: `https://example.com/${'a'.repeat(400)}.svg`, alt: 'b'.repeat(120) },
      brandPanel: { src: `https://example.com/${'c'.repeat(400)}.png`, alt: 'd'.repeat(120) },
    },
  });
  assert.ok(serializeThemeProfile(heavy).length < THEME_PROFILE_SETTING.max_length);
  assert.ok(DEFAULT_THEME_KNOBS);
});
