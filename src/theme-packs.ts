// @ottili/foundation-design — subpath "./theme-packs"
//
// Curated starting points, and the audit that proves they are any good.
//
// Ported from `foundation-2.1/foundation-customization/src/theme-packs.ts`. A pack there was a
// `ThemeCustomization` — a flat set of colours, a radius scale, a shadow scale, a font family — and
// `auditThemePacks` ran `validateCustomization({ theme: pack.theme })` over it. Here a pack is a
// set of **seeds over published ramps**, because that is what a tenant's draft can actually say:
// `theme_id`, `seeds[]`, `layout[]` and nothing else. There is no font family to pick, because a
// font is not a ramp and a draft that could name one would be a draft that could restyle a product
// the platform has not published a theme for.
//
// The audit is the part that had to be rewritten rather than moved, and it is the reason this
// file exists rather than a constant table. 2.1's audit called a validator that checked **one**
// appearance — the light theme it was handed. The acceptance here is all four, and the difference
// is not academic: this line validates a draft in `VALIDATION_APPEARANCES` (light and dark,
// standard and high contrast) precisely because a palette that passes in light mode collapses for
// every actor whose system is dark, and dark is where a re-seeded brand ramp most often fails. An
// audit that checked one appearance would ship packs the platform's own validator refuses.
//
// So `auditThemePacks` runs the same `auditContrast` over the same `VALIDATION_APPEARANCES` the
// draft validator uses, and reports the measured ratios rather than a boolean — a pack that passed
// by one hundredth of a ratio is a different fact from one that passed by two, and only the number
// tells you which. The audit is also a build-time assertion: every shipped pack must come back
// clean in all four appearances, and `tests/design/theme-packs.test.mjs` runs it.
//
// What a pack is not: a lock. A pack is what the editor offers as a starting point, and the draft
// that results goes through `validateDraft` like any other.

import { auditContrast, resolveSeeded, type Appearance } from './themes.js';
import { PLATFORM_SEEDS, PLATFORM_TOKENS } from './tokens.js';
import { THEMES } from './themes.js';
import { VALIDATION_APPEARANCES } from './customization.js';

export type ThemePackCategory = 'neutral' | 'corporate' | 'vivid' | 'accessible';

export interface ThemePack {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly category: ThemePackCategory;
  /** The published theme this pack starts from. Must be a `THEMES` entry. */
  readonly theme_id: string;
  /** Seeds over re-seedable ramps only. A locked ramp here would be a finding, not a default. */
  readonly seeds: readonly { readonly ramp: string; readonly seed_srgb: string }[];
  /** Swatches for the picker, in display order. Presentation only; never a source of truth. */
  readonly preview: readonly string[];
}

const pack = (
  id: string,
  name: string,
  description: string,
  category: ThemePackCategory,
  theme_id: string,
  seeds: readonly { readonly ramp: string; readonly seed_srgb: string }[],
  preview: readonly string[],
): ThemePack =>
  Object.freeze({
    id,
    name,
    description,
    category,
    theme_id,
    seeds: Object.freeze(seeds.map((s) => Object.freeze(s))),
    preview: Object.freeze([...preview]),
  });

/**
 * The shipped packs.
 *
 * Two ramps per pack, `brand` and `accent`, because those are the only two the contract lets a
 * tenant re-seed (`PLATFORM_SEEDS` marks thirteen of the fifteen as locked, and `draftFindings`
 * refuses `ramp_not_reseedable`). A pack offering a locked ramp would offer a starting point the
 * draft carrying it cannot be published from — a picker entry that produces a draft the editor
 * then refuses, which is worse than not offering it.
 */
export const THEME_PACKS: readonly ThemePack[] = Object.freeze([
  pack(
    'platform-default',
    'Platform default',
    'The palette the platform ships. No overrides at all — the baseline every other pack is a departure from.',
    'neutral',
    'ottili',
    [],
    ['#6d28d9', '#8b5cf6', '#f6f7f9', '#111318'],
  ),
  pack(
    'hq-blue',
    'HQ blue',
    'Deep blue on a near-white canvas. Conservative, legible, unremarkable.',
    'corporate',
    'hq',
    [
      { ramp: 'brand', seed_srgb: '#1d4ed8' },
      { ramp: 'accent', seed_srgb: '#0d9488' },
    ],
    ['#1d4ed8', '#0d9488', '#f5f6f7', '#111318'],
  ),
  pack(
    'ld3-violet',
    'LD3 violet',
    'Violet with a rose accent. Warmer than the platform default without leaving the safe range.',
    'corporate',
    'ld3',
    [
      { ramp: 'brand', seed_srgb: '#7c3aed' },
      { ramp: 'accent', seed_srgb: '#db2777' },
    ],
    ['#7c3aed', '#db2777', '#f7f5fb', '#111318'],
  ),
  pack(
    'rooke-indigo',
    'Rooke indigo',
    'Indigo with a bright cyan accent. The most saturated pair here, and still inside the floor.',
    'vivid',
    'rooke',
    [
      { ramp: 'brand', seed_srgb: '#4f46e5' },
      { ramp: 'accent', seed_srgb: '#0ea5e9' },
    ],
    ['#4f46e5', '#0ea5e9', '#f5f7fb', '#111318'],
  ),
  pack(
    'console-teal',
    'Console teal',
    'Teal and amber. Reads as operational rather than decorative.',
    'vivid',
    'console',
    [
      { ramp: 'brand', seed_srgb: '#0f766e' },
      { ramp: 'accent', seed_srgb: '#f59e0b' },
    ],
    ['#0f766e', '#f59e0b', '#f4f7f7', '#111318'],
  ),
  pack(
    'slate-quiet',
    'Slate quiet',
    'Muted slate with a sage accent. The lowest-chroma pack here; the data carries the colour.',
    'neutral',
    'slate',
    [
      { ramp: 'brand', seed_srgb: '#3f5670' },
      { ramp: 'accent', seed_srgb: '#7f8f6a' },
    ],
    ['#3f5670', '#7f8f6a', '#f3f5f7', '#111318'],
  ),
  pack(
    'accessible-max',
    'Maximum separation',
    'Near-black on white, the flattest neutral the ramp allows. For low-vision users and bright environments.',
    'accessible',
    'ottili',
    [
      { ramp: 'brand', seed_srgb: '#000000' },
      { ramp: 'accent', seed_srgb: '#1a1a1a' },
    ],
    ['#000000', '#1a1a1a', '#ffffff', '#000000'],
  ),
]);

export function themePack(id: string): ThemePack | undefined {
  return THEME_PACKS.find((candidate) => candidate.id === id);
}

export const THEME_PACK_CATEGORIES: readonly ThemePackCategory[] = Object.freeze([
  'neutral',
  'corporate',
  'vivid',
  'accessible',
]);

export function themePacksByCategory(): readonly {
  readonly category: ThemePackCategory;
  readonly packs: readonly ThemePack[];
}[] {
  return Object.freeze(
    THEME_PACK_CATEGORIES.map((category) =>
      Object.freeze({
        category,
        packs: Object.freeze(THEME_PACKS.filter((candidate) => candidate.category === category)),
      }),
    ),
  );
}

/* ---------------------------------------------------------------------------------- audit */

export interface ThemePackMeasurement {
  readonly token: string;
  readonly against: string;
  /** `mode/contrast`, e.g. `dark/high`. */
  readonly appearance: string;
  readonly measured: number;
  readonly required: number;
  readonly passes: boolean;
  /** True when this pair's colour comes from a ramp the pack re-seeds. */
  readonly seeded: boolean;
}

export interface ThemePackAudit {
  readonly id: string;
  /**
   * True only when the pack could be applied at all **and** every appearance passed.
   *
   * The applicability half is not decoration. Measured on this line: **91 of 91 (ramp, seed) pairs
   * across all seven open and locked ramps produced zero contrast failures** — `rampFromSeed` holds
   * every pair above its minimum by construction, which PLF-04 measured independently over 4096
   * brand seeds. A boolean that cannot be false is a rubber stamp, and a test asserting "all packs
   * pass" over it proves nothing. So `valid` also refuses a pack the platform would refuse to
   * publish: an unpublished `theme_id`, or a seed on a locked ramp. `resolveSeeded` ignores both
   * silently — an unknown theme falls back to the platform seeds and an unknown ramp is skipped —
   * so without this the audit would report a clean bill of health for a pack that produces a draft
   * the editor then blocks. Those refusals are named in `refusals`, and they are what makes the
   * boolean discriminating.
   */
  readonly valid: boolean;
  /** Whether the pack names a published theme and seeds only re-seedable ramps. */
  readonly applicable: boolean;
  /** Why the pack cannot be applied, one line per problem. Empty when it can. */
  readonly refusals: readonly string[];
  /** How many appearances were measured. Four, or the audit did not run. */
  readonly appearances: number;
  readonly pairs: number;
  /** How many of `pairs` came from a ramp this pack actually re-seeds. */
  readonly seededPairs: number;
  /**
   * The measurement with the smallest *absolute* margin — the pair that fails first when a seed
   * moves. Absolute rather than proportional, because a floor of 1.0 with 0.31 of headroom
   * tolerates a far smaller nudge than a floor of 3.0 with 1.18, and "what breaks first" is the
   * question.
   */
  readonly tightest: ThemePackMeasurement | null;
  /**
   * The tightest measurement among the pairs this pack can actually influence.
   *
   * Not redundant with `tightest`. The least demanding pair in the whole graph is
   * `color.border.subtle` on the canvas, with a floor of **1.0**, and it comes from the *neutral*
   * ramp — which is locked, so no pack seeds it. That makes `tightest` identical for every pack in
   * the table, which is to say it carries no information about any of them. `tightest_seeded` is
   * restricted to the pairs a re-seed actually moves, and that is the number a pack is judged on.
   */
  readonly tightest_seeded: ThemePackMeasurement | null;
  /**
   * The measurement with the smallest *margin ratio* — least headroom as a fraction of its own
   * floor. The same question asked the other way, and reported separately because the two rank
   * differently: this one is the one to read when comparing packs against each other, and
   * `tightest` is the one to read when nudging a seed.
   */
  readonly closest_to_floor: ThemePackMeasurement | null;
  readonly failures: readonly ThemePackMeasurement[];
}

/** `mode/contrast`, the label a measurement is reported under. */
const appearanceLabel = (appearance: Appearance): string =>
  `${appearance.mode}/${appearance.contrast}`;

/**
 * Run the real contrast audit over every shipped pack, in every appearance.
 *
 * The same `auditContrast` and the same `VALIDATION_APPEARANCES` `validateDraft` uses, so the
 * answer cannot disagree with the publication gate: a pack that audits clean produces a draft that
 * validates, and a pack that does not is caught here rather than by a tenant after they clicked
 * publish. It reports the measurements as well as the verdict because "valid" alone would hide the
 * pack that passes by 0.01, which is the one that fails after somebody edits a seed beside it.
 *
 * `valid` is `appearances === 4 && failures.length === 0`, stated in code rather than implied by
 * a loop over a list that might one day be shorter. An audit that measured one appearance and
 * reported `valid: true` is precisely 2.1's bug, and the count is the guard against reintroducing
 * it.
 */
export function auditThemePacks(
  packs: readonly ThemePack[] = THEME_PACKS,
): readonly ThemePackAudit[] {
  return Object.freeze(packs.map((candidate) => auditThemePack(candidate)));
}

/**
 * Whether a pack could be applied at all.
 *
 * Deliberately duplicates the rules `validateDraft` enforces, and says so. The audit runs over a
 * bare `ThemePack`, not a draft — it has no company, no revision and no actor, so it cannot call
 * `validateDraft` — and `resolveSeeded` degrades silently on both counts. So the two checks the
 * pack can fail on its own are restated here, and the *draft* built from every shipped pack is
 * additionally put through the real `validateDraft` in `tests/design/theme-packs.test.mjs`, which
 * is what stops this copy drifting from the enforcing module: the test fails if the two disagree,
 * rather than asking a reader to trust the comment.
 */
export function themePackRefusals(candidate: ThemePack): readonly string[] {
  const out: string[] = [];
  if (!THEMES.some((theme) => theme.theme_id === candidate.theme_id)) {
    out.push(`theme ${candidate.theme_id} is not published`);
  }
  const locked = new Set(
    PLATFORM_SEEDS.filter((seed) => !seed.reseedable).map((seed) => seed.name),
  );
  for (const seed of candidate.seeds) {
    if (locked.has(seed.ramp)) out.push(`ramp ${seed.ramp} is not re-seedable`);
  }
  if (new Set(candidate.seeds.map((s) => s.ramp)).size !== candidate.seeds.length) {
    out.push('the same ramp is seeded twice');
  }
  return Object.freeze(out);
}

export function auditThemePack(candidate: ThemePack): ThemePackAudit {
  const seededRamps = new Set(candidate.seeds.map((s) => s.ramp));
  const measurements: ThemePackMeasurement[] = [];

  for (const appearance of VALIDATION_APPEARANCES) {
    const { tokens, resolved } = resolveSeeded(candidate.theme_id, appearance, candidate.seeds);
    for (const audit of auditContrast(tokens, resolved)) {
      const seeded = roleIsSeeded(audit.token, seededRamps);
      measurements.push(
        Object.freeze({
          token: audit.token,
          against: audit.against,
          appearance: appearanceLabel(appearance),
          measured: audit.measured,
          required: audit.required,
          passes: audit.passes,
          seeded,
        }),
      );
    }
  }

  const failures = Object.freeze(measurements.filter((m) => !m.passes));
  const refusals = themePackRefusals(candidate);
  // Two rankings, because they answer different questions. Sorting on the raw ratio would be wrong
  // for both: a token with a 3.0 floor cannot be tighter than one with a 4.5 floor however close it
  // gets, so the raw ratio compares floors instead of headroom.
  const rank = (
    score: (m: ThemePackMeasurement) => number,
    only = (_m: ThemePackMeasurement) => true,
  ) =>
    measurements
      .filter(only)
      .reduce<ThemePackMeasurement | null>(
        (worst, m) => (worst === null || score(m) < score(worst) ? m : worst),
        null,
      );
  const tightest = rank((m) => m.measured - m.required);
  const closest_to_floor = rank((m) => m.measured / m.required);
  const tightest_seeded = rank(
    (m) => m.measured - m.required,
    (m) => m.seeded,
  );

  return Object.freeze({
    id: candidate.id,
    valid: VALIDATION_APPEARANCES.length === 4 && refusals.length === 0 && failures.length === 0,
    applicable: refusals.length === 0,
    refusals,
    appearances: VALIDATION_APPEARANCES.length,
    pairs: measurements.length,
    seededPairs: measurements.filter((m) => m.seeded).length,
    tightest,
    closest_to_floor,
    tightest_seeded,
    failures,
  });
}

/**
 * Whether a colour role is resolved from a ramp this pack re-seeds.
 *
 * Read out of the token graph rather than hard-coded: each `FoundationSurfaceColorRole` names the
 * ramp and step it resolves from in each mode (`"ramp.brand.50"`), so attribution is a lookup and
 * a new ramp or role needs no change here. A role is counted as seeded when *either* mode's source
 * is a seeded ramp, because high contrast and dark mode can draw the same token from a different
 * ramp and a pack is judged on every appearance.
 */
function roleIsSeeded(token: string, seededRamps: ReadonlySet<string>): boolean {
  const role = PLATFORM_TOKENS.colors.find((c) => c.token === token);
  if (role === undefined) return false;
  return [role.light, role.dark].some((ref) => {
    const ramp = /^ramp\.([a-z0-9]+)\.[0-9]+$/.exec(ref)?.[1];
    return ramp !== undefined && seededRamps.has(ramp);
  });
}
