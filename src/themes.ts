// @ottili/foundation-design — subpath "./themes"
//
// Product themes and the resolution from a token graph plus an appearance to concrete values.
//
// A theme names ramp seeds. It cannot name a component, a state, an action or a semantic role,
// which is what keeps "HQ, LD3, Rooke and Console look different" from becoming "HQ, LD3, Rooke
// and Console are different products with a shared logo". Everything that differs between them
// is in this file; everything that must not differ is in `./components` and `./states`.

import {
  contrastRatio,
  relativeLuminance,
  resolveRampStep,
  type FoundationSurfaceStatusRole,
  type FoundationSurfaceThemeDescriptor,
  type FoundationSurfaceTokenSet,
} from '@ottili/foundation-contracts/design';
import { KIT_PALETTE, KIT_ROLE_MAP } from './kit-palette.js';
import { PLATFORM_SEEDS, PLATFORM_TOKENS, rampFromSeed, type RampSeed } from './tokens.js';

const PLATFORM_RAMPS = new Map(PLATFORM_TOKENS.ramps.map((ramp) => [ramp.name, ramp]));

export const MODULE_ID = 'ottili.foundation.design/themes' as const;

export type ThemeMode = 'light' | 'dark';
export type Density = 'compact' | 'comfortable' | 'spacious';
export type ContrastLevel = 'standard' | 'high';

export interface Appearance {
  readonly mode: ThemeMode;
  readonly density: Density;
  readonly contrast: ContrastLevel;
  /** Percent, as the Foundation preference carries it. 100 is unscaled. */
  readonly uiScale: number;
  readonly reducedMotion: boolean;
  readonly direction: 'ltr' | 'rtl';
}

export const DEFAULT_APPEARANCE: Appearance = Object.freeze({
  mode: 'light',
  density: 'comfortable',
  contrast: 'standard',
  uiScale: 100,
  reducedMotion: false,
  direction: 'ltr',
});

const theme = (
  id: string,
  seeds: readonly { readonly ramp: string; readonly seed_srgb: string }[],
): FoundationSurfaceThemeDescriptor =>
  Object.freeze({
    theme_id: id,
    title_key: `foundation.theme.${id}`,
    seeds: Object.freeze(seeds.map((s) => Object.freeze(s))),
    supports: Object.freeze({
      modes: Object.freeze(['light', 'dark'] as const),
      densities: Object.freeze(['compact', 'comfortable', 'spacious'] as const),
      contrast: Object.freeze(['standard', 'high'] as const),
    }),
    logo_url: null,
  }) as unknown as FoundationSurfaceThemeDescriptor;

/**
 * The published themes.
 *
 * Each product re-seeds brand, accent and neutral. Neutral is the one that does most of the
 * work: Rooke's slate chrome and Console's zinc chrome read as different products long before
 * anyone notices the accent, which is why a theme that only swapped the brand hue produced the
 * identical-dashboard look this workstream's no-go list forbids.
 */
export const THEMES: readonly FoundationSurfaceThemeDescriptor[] = Object.freeze([
  // One look, one accent per product (`kit-tokens.css`): HQ and the Console carry the Ottili
  // violet on the platform neutral, LD3 its emerald.
  theme('ottili', [
    { ramp: 'brand', seed_srgb: '#6d28d9' },
    { ramp: 'accent', seed_srgb: '#8b5cf6' },
    { ramp: 'neutral', seed_srgb: '#71717a' },
  ]),
  theme('hq', [
    { ramp: 'brand', seed_srgb: '#6d28d9' },
    { ramp: 'accent', seed_srgb: '#0d9488' },
    { ramp: 'neutral', seed_srgb: '#71717a' },
  ]),
  theme('ld3', [
    { ramp: 'brand', seed_srgb: '#047857' },
    { ramp: 'accent', seed_srgb: '#db2777' },
    { ramp: 'neutral', seed_srgb: '#71717a' },
  ]),
  theme('rooke', [
    { ramp: 'brand', seed_srgb: '#4f46e5' },
    { ramp: 'accent', seed_srgb: '#0ea5e9' },
    { ramp: 'neutral', seed_srgb: '#334155' },
  ]),
  theme('console', [
    { ramp: 'brand', seed_srgb: '#6d28d9' },
    { ramp: 'accent', seed_srgb: '#f59e0b' },
    { ramp: 'neutral', seed_srgb: '#71717a' },
  ]),
  theme('slate', [
    { ramp: 'brand', seed_srgb: '#3f5670' },
    { ramp: 'accent', seed_srgb: '#7f8f6a' },
    { ramp: 'neutral', seed_srgb: '#6b7280' },
  ]),
]);

/** Apply a theme's seeds to the platform seed list. Unnamed ramps keep the platform seed. */
export function seedsFor(
  themeId: string,
  overrides: readonly { readonly ramp: string; readonly seed_srgb: string }[] = [],
): readonly RampSeed[] {
  const descriptor = THEMES.find((t) => t.theme_id === themeId);
  const named = new Map<string, string>();
  for (const seed of descriptor?.seeds ?? []) named.set(seed.ramp, seed.seed_srgb);
  for (const seed of overrides) named.set(seed.ramp, seed.seed_srgb);
  return Object.freeze(
    PLATFORM_SEEDS.map((s) => {
      const replacement = named.get(s.name);
      return replacement === undefined ? s : Object.freeze({ ...s, seed: replacement });
    }),
  );
}

/**
 * The high-contrast substitutions.
 *
 * Written out rather than computed as a step shift. A shift would move every role by the same
 * amount, including the ones that are already at the end of their ramp, and a role that cannot
 * move would silently stay where it was — a high-contrast mode that is high contrast for most of
 * the interface is worse than none, because the parts it missed are the parts nobody re-checked.
 */
const HIGH_CONTRAST: Readonly<Record<string, readonly [string, string]>> = Object.freeze({
  'color.text.primary': ['ramp.neutral.1000', 'ramp.neutral.0'],
  'color.text.secondary': ['ramp.neutral.1000', 'ramp.neutral.0'],
  'color.text.muted': ['ramp.neutral.900', 'ramp.neutral.200'],
  'color.border.subtle': ['ramp.neutral.500', 'ramp.neutral.400'],
  'color.border.default': ['ramp.neutral.700', 'ramp.neutral.400'],
  'color.border.control': ['ramp.neutral.700', 'ramp.neutral.400'],
  'color.surface.hover': ['ramp.neutral.300', 'ramp.neutral.600'],
  'color.surface.canvas': ['ramp.neutral.0', 'ramp.neutral.1000'],
  'color.surface.zone': ['ramp.neutral.0', 'ramp.neutral.1000'],
  'color.surface.sidebar': ['ramp.neutral.0', 'ramp.neutral.1000'],
  'color.surface.band': ['ramp.neutral.25', 'ramp.neutral.1000'],
  'color.focus.ring': ['ramp.brand.900', 'ramp.brand.200'],
});

/**
 * The kit's light values by colour role, with its card radius and shadows.
 *
 * @deprecated The default theme already resolves to these; read `resolveTheme` or `KIT_PALETTE`.
 */
export const OTTILI_PRODUCT_TOKENS: Readonly<{
  readonly colors: Readonly<Record<string, string>>;
  readonly dimensions: Readonly<Record<string, number>>;
  readonly elevation: Readonly<Record<string, string>>;
}> = Object.freeze({
  colors: Object.freeze(
    Object.fromEntries(Object.entries(KIT_ROLE_MAP).map(([role, name]) => [role, KIT_PALETTE[name]![0]])),
  ),
  dimensions: Object.freeze({ 'radius.card': 12 }),
  elevation: Object.freeze({
    'elevation.ambient': '0 1px 2px rgba(16,16,24,0.05)',
    'elevation.overlay': '0 16px 40px -12px rgba(16,16,24,0.22), 0 4px 12px -4px rgba(16,16,24,0.08)',
  }),
});

export interface ResolvedSeries {
  readonly index: number;
  readonly color: string;
  readonly dashPattern: string;
  readonly marker: string;
}

/**
 * One bucket of the sequential data-visualisation scale.
 *
 * A heatmap, a density plot and a choropleth all encode *magnitude*, and magnitude is not a
 * category: the eight categorical series are deliberately hard to order, which is exactly wrong
 * here. Encoding magnitude as opacity over an arbitrary background is worse still — it produces
 * a cell whose text contrast depends on the value it happens to hold, so the lightest cells of
 * every heatmap fail contrast and no snapshot ever notices. Each bucket therefore carries the
 * fill *and* the text colour that was measured against it.
 */
export interface ResolvedSequentialStep {
  readonly bucket: number;
  readonly fill: string;
  /** Text colour on this fill, chosen by measurement, never assumed. */
  readonly on: string;
  readonly measured: number;
}

/** How many buckets the sequential scale has. Five is the most a reader can rank by eye. */
export const SEQUENTIAL_BUCKETS = 5;

/** The ramp the sequential scale is cut from. Not re-seedable: magnitude is not brand. */
const SEQUENTIAL_RAMP = 'viz';

/** Ladders per appearance: low magnitude sits nearest the canvas, high magnitude furthest. */
const SEQUENTIAL_LADDER: Readonly<Record<ThemeMode, readonly number[]>> = Object.freeze({
  light: Object.freeze([100, 300, 500, 700, 900]),
  dark: Object.freeze([900, 800, 700, 400, 200]),
});

/** Body-text contrast floor. A number in a cell is body text, whatever the cell is for. */
const SEQUENTIAL_MIN_CONTRAST = 4.5;

export interface ResolvedTheme {
  readonly themeId: string;
  readonly appearance: Appearance;
  readonly colors: Readonly<Record<string, string>>;
  readonly dimensions: Readonly<Record<string, number>>;
  readonly typography: Readonly<
    Record<
      string,
      {
        readonly size: number;
        readonly line: number;
        readonly weight: number;
        readonly tracking: number;
      }
    >
  >;
  readonly motion: Readonly<Record<string, number>>;
  readonly elevation: Readonly<Record<string, string>>;
  readonly layers: Readonly<Record<string, number>>;
  readonly focus: { readonly width: number; readonly offset: number; readonly style: string };
  readonly series: readonly ResolvedSeries[];
  readonly sequential: readonly ResolvedSequentialStep[];
  readonly status: Readonly<Record<string, FoundationSurfaceStatusRole['intent']>>;
}

/** Motion durations after the reduced-motion policy has been applied. */
const INSTANT_CLAMP_MS = 60;

/**
 * Resolve everything a renderer needs into flat maps.
 *
 * The resolution happens once per appearance, not once per component. A component that resolved
 * its own tokens would resolve them under whatever appearance was current when it rendered,
 * which is how half a page ends up in the previous density after a preference change.
 */
export function resolveTheme(
  tokens: FoundationSurfaceTokenSet,
  themeId: string,
  appearance: Appearance,
): ResolvedTheme {
  const scale = appearance.uiScale / 100;
  const colors: Record<string, string> = {};
  const refs: Record<string, string> = {};
  for (const role of tokens.colors) {
    const substitution = appearance.contrast === 'high' ? HIGH_CONTRAST[role.token] : undefined;
    const ref =
      substitution === undefined
        ? appearance.mode === 'light'
          ? role.light
          : role.dark
        : appearance.mode === 'light'
          ? substitution[0]
          : substitution[1];
    const value = resolveRampStep(tokens.ramps, ref);
    if (value === null) throw new ThemeResolutionError(role.token, ref);
    colors[role.token] = value;
    refs[role.token] = ref;
  }
  autoCorrectContrast(tokens, colors, refs);
  applyKitPalette(tokens, colors, refs, appearance);

  const dimensions: Record<string, number> = {};
  for (const role of [...tokens.space, ...tokens.radius]) {
    dimensions[role.token] = Math.round(role.per_density[appearance.density] * scale);
  }

  const typography: Record<
    string,
    { size: number; line: number; weight: number; tracking: number }
  > = {};
  for (const role of tokens.type) {
    typography[role.token] = {
      size: Math.round(role.size_px * scale * 100) / 100,
      line: Math.round(role.line_height_px * scale * 100) / 100,
      weight: role.weight,
      tracking: (role.tracking_milli_em ?? 0) / 1000,
    };
  }

  const motion: Record<string, number> = {};
  for (const role of tokens.motion) {
    if (!appearance.reducedMotion) {
      motion[role.token] = role.duration_ms;
      continue;
    }
    motion[role.token] =
      role.reduced_motion === 'disable'
        ? 0
        : role.reduced_motion === 'shorten'
          ? Math.min(role.duration_ms, INSTANT_CLAMP_MS)
          : role.duration_ms;
  }

  const elevation: Record<string, string> = {};
  for (const role of tokens.elevation) {
    elevation[role.token] = appearance.mode === 'light' ? role.shadow_light : role.shadow_dark;
  }

  const layers: Record<string, number> = {};
  for (const role of tokens.layers) layers[role.token] = role.index;

  const focusToken = appearance.contrast === 'high' ? 'focus.high-contrast' : 'focus.default';
  const focusRole = tokens.focus.find((f) => f.token === focusToken) ?? tokens.focus[0];
  if (focusRole === undefined) throw new ThemeResolutionError('focus', focusToken);

  const status: Record<string, FoundationSurfaceStatusRole['intent']> = {};
  for (const role of tokens.status) status[role.status] = role.intent;

  const ladder = SEQUENTIAL_LADDER[appearance.mode];
  const sequential: ResolvedSequentialStep[] = ladder.map((step, bucket) => {
    const ref = `ramp.${SEQUENTIAL_RAMP}.${step}`;
    const fill = resolveRampStep(tokens.ramps, ref);
    if (fill === null) throw new ThemeResolutionError(`dataviz.sequential.${bucket}`, ref);
    // Both candidates are measured and the better one wins. Picking by lightness threshold is
    // the usual shortcut and it is wrong near the middle of every ramp, where the two candidates
    // are within a tenth of a ratio point of one another.
    const candidates = [colors['color.text.primary'], colors['color.text.inverse']].filter(
      (c): c is string => c !== undefined,
    );
    let best = { on: '', measured: 0 };
    for (const candidate of candidates) {
      const measured = contrastRatio(candidate, fill) ?? 0;
      if (measured > best.measured) best = { on: candidate, measured };
    }
    if (best.measured < SEQUENTIAL_MIN_CONTRAST) {
      throw new SequentialContrastError(bucket, fill, best.on, best.measured);
    }
    return Object.freeze({
      bucket,
      fill,
      on: best.on,
      measured: Math.round(best.measured * 100) / 100,
    });
  });

  return Object.freeze({
    themeId,
    appearance,
    colors: Object.freeze(colors),
    dimensions: Object.freeze(dimensions),
    typography: Object.freeze(typography),
    motion: Object.freeze(motion),
    elevation: Object.freeze(elevation),
    layers: Object.freeze(layers),
    focus: Object.freeze({
      width: focusRole.width_px,
      offset: focusRole.offset_px,
      style: focusRole.style,
    }),
    series: Object.freeze(
      tokens.dataviz.map((s) => {
        const value = resolveRampStep(tokens.ramps, s.color);
        if (value === null) throw new ThemeResolutionError(`dataviz.${s.index}`, s.color);
        return Object.freeze({
          index: s.index,
          color: value,
          dashPattern: s.dash_pattern,
          marker: s.marker,
        });
      }),
    ),
    sequential: Object.freeze(sequential),
    status: Object.freeze(status),
  });
}

/**
 * Paint the roles with the Ottili kit's exact values.
 *
 * A role keeps its derived value when the ramp it reads was re-seeded (a company colour or a
 * theme set must show), in high contrast, when the kit's value is translucent (the contrast gate
 * measures opaque colours), and when the kit's value would miss a contrast floor against a
 * re-seeded partner.
 */
function applyKitPalette(
  tokens: FoundationSurfaceTokenSet,
  colors: Record<string, string>,
  refs: Record<string, string>,
  appearance: Appearance,
): void {
  if (appearance.contrast === 'high') return;
  const untouched = new Set(
    tokens.ramps
      .filter((ramp) => {
        const platform = PLATFORM_RAMPS.get(ramp.name);
        return platform !== undefined && ramp.steps.every((s, i) => s.srgb === platform.steps[i]?.srgb);
      })
      .map((ramp) => ramp.name),
  );
  const derived = new Map<string, string>();
  for (const [role, name] of Object.entries(KIT_ROLE_MAP)) {
    const ramp = /^ramp\.([a-z0-9-]+)\./.exec(refs[role] ?? '')?.[1];
    const value = KIT_PALETTE[name]?.[appearance.mode === 'light' ? 0 : 1];
    if (ramp === undefined || !untouched.has(ramp) || value === undefined || !/^#[0-9a-f]{6}$/i.test(value)) continue;
    derived.set(role, colors[role]!);
    colors[role] = value;
  }
  // Reverting one side can leave another pair short, so repeat until nothing moves. The derived
  // values passed the gate together, which bounds the loop.
  let reverted = true;
  while (reverted) {
    reverted = false;
    for (const role of tokens.colors) {
      const pair = role.contrast_pair;
      const floor = role.min_contrast;
      if (pair === null || pair === undefined || floor === null || floor === undefined) continue;
      const own = colors[role.token];
      const against = colors[pair];
      if (own === undefined || against === undefined || (contrastRatio(own, against) ?? 0) >= floor) continue;
      for (const side of [role.token, pair]) {
        const original = derived.get(side);
        if (original === undefined) continue;
        colors[side] = original;
        derived.delete(side);
        reverted = true;
      }
    }
  }
}

/**
 * Keep every contrast pair above its floor when a company re-seeds a ramp (DESIGN_BRIEF §5:
 * "contrast floor auto-corrected when a company picks a colour").
 *
 * The ladder fixes lightness per step, so a hue decides how much luminance a step has: the brand
 * fill sits at step 600, which carries white text for blue but not for green or amber. Instead of
 * refusing those brands, the re-seedable side of a failing pair walks along its own ramp — darker
 * against light partners, lighter against dark ones — until the pair passes. Platform ramps
 * (neutral, status, ink) are never moved: their roles are designed to pass, and a failure there
 * is a token-graph defect that `auditContrast` must still report. Dependent roles follow: the
 * brand hover stays one step beyond the corrected fill.
 *
 * A pair that touches a re-seedable ramp keeps `RESEED_MARGIN` above its floor, not merely the
 * floor itself: a company colour that lands at 4.51:1 passes today and fails after the next
 * rounding change, and the platform's own hairline (1.13 against 1.0) must stay the tightest
 * pair in the graph so the audits keep ranking what a pack actually moves.
 */
const RESEED_MARGIN = 0.2;

function autoCorrectContrast(
  tokens: FoundationSurfaceTokenSet,
  colors: Record<string, string>,
  refs: Record<string, string>,
): void {
  const ramps = new Map(tokens.ramps.map((ramp) => [ramp.name, ramp]));
  const parse = (ref: string): { ramp: string; step: number } | null => {
    const match = /^ramp\.([a-z0-9-]+)\.(\d+)$/.exec(ref);
    return match === null ? null : { ramp: match[1]!, step: Number(match[2]) };
  };
  const movable = (token: string): boolean => {
    const parsed = parse(refs[token] ?? '');
    return parsed !== null && ramps.get(parsed.ramp)?.reseedable === true;
  };
  const corrected = new Map<string, number>();
  for (const role of tokens.colors) {
    const pair = role.contrast_pair;
    const floor = role.min_contrast;
    if (pair === null || pair === undefined || floor === null || floor === undefined) continue;
    const own = colors[role.token];
    const against = colors[pair];
    if (own === undefined || against === undefined) continue;
    // Move the re-seedable side; if both are, move the role's own colour.
    const target = movable(role.token) ? role.token : movable(pair) ? pair : null;
    if (target === null) continue;
    const required = floor + RESEED_MARGIN;
    if ((contrastRatio(own, against) ?? 0) >= required) continue;
    const other = target === role.token ? against : own;
    const parsed = parse(refs[target]!)!;
    const steps = ramps.get(parsed.ramp)!.steps.map((s) => s.step);
    const darker = (relativeLuminance(other) ?? 0) > 0.18;
    let index = steps.indexOf(parsed.step);
    while ((contrastRatio(target === role.token ? colors[target]! : own, target === role.token ? against : colors[target]!) ?? 0) < required) {
      index += darker ? 1 : -1;
      if (index < 0 || index >= steps.length) break;
      const ref = `ramp.${parsed.ramp}.${steps[index]}`;
      const value = resolveRampStep(tokens.ramps, ref);
      if (value === null) break;
      colors[target] = value;
      refs[target] = ref;
      corrected.set(target, index);
    }
  }
  // The hover of a corrected brand fill stays one step further in the same direction.
  const fill = corrected.get('color.fill.brand');
  if (fill !== undefined && refs['color.fill.brand-hover'] !== undefined) {
    const parsed = parse(refs['color.fill.brand'] ?? '')!;
    const steps = ramps.get(parsed.ramp)!.steps.map((s) => s.step);
    const next = steps[Math.min(fill + 1, steps.length - 1)];
    const value = resolveRampStep(tokens.ramps, `ramp.${parsed.ramp}.${next}`);
    if (value !== null) colors['color.fill.brand-hover'] = value;
  }
}

/**
 * A sequential bucket that no text colour can sit on.
 *
 * This is a token-graph defect, not a rendering accident, so it is raised where the graph is
 * resolved rather than left for a browser check to find on one page out of five hundred.
 */
export class SequentialContrastError extends Error {
  readonly reason_code = 'sequential_contrast_floor' as const;
  constructor(
    readonly bucket: number,
    readonly fill: string,
    readonly best: string,
    readonly measured: number,
  ) {
    super(
      `sequential bucket ${bucket} (${fill}) reaches only ${measured}:1 against its best text colour ${best}`,
    );
    this.name = 'SequentialContrastError';
  }
}

export class ThemeResolutionError extends Error {
  readonly reason_code = 'token_unresolved' as const;
  constructor(
    readonly token: string,
    readonly reference: string,
  ) {
    super(`${token} refers to ${reference}, which resolves to nothing`);
    this.name = 'ThemeResolutionError';
  }
}

/**
 * Custom properties for a resolved theme.
 *
 * Names are derived from token names by one substitution, so a reader who knows the token knows
 * the property. There is no mapping table: a table is a second naming authority, and a renaming
 * that updated only one of the two would produce a stylesheet that silently falls back.
 */
export function cssVariableName(token: string): string {
  return `--ottili-${token.replace(/\./g, '-')}`;
}

export function cssVariables(resolved: ResolvedTheme): Readonly<Record<string, string>> {
  const out: Record<string, string> = {};
  for (const [token, value] of Object.entries(resolved.colors)) out[cssVariableName(token)] = value;
  for (const [token, value] of Object.entries(resolved.dimensions)) {
    out[cssVariableName(token)] = `${value}px`;
  }
  for (const [token, value] of Object.entries(resolved.typography)) {
    out[`${cssVariableName(token)}-size`] = `${value.size}px`;
    out[`${cssVariableName(token)}-line`] = `${value.line}px`;
    out[`${cssVariableName(token)}-weight`] = String(value.weight);
    out[`${cssVariableName(token)}-tracking`] = `${value.tracking}em`;
  }
  for (const [token, value] of Object.entries(resolved.motion)) {
    out[cssVariableName(token)] = `${value}ms`;
  }
  for (const [token, value] of Object.entries(resolved.elevation))
    out[cssVariableName(token)] = value;
  for (const [token, value] of Object.entries(resolved.layers))
    out[cssVariableName(token)] = String(value);
  out['--ottili-focus-width'] = `${resolved.focus.width}px`;
  out['--ottili-focus-offset'] = `${resolved.focus.offset}px`;
  out['--ottili-focus-style'] = resolved.focus.style;
  resolved.series.forEach((s) => {
    out[`--ottili-dataviz-${s.index}-color`] = s.color;
    out[`--ottili-dataviz-${s.index}-dash`] = s.dashPattern;
    out[`--ottili-dataviz-${s.index}-marker`] = s.marker;
  });
  resolved.sequential.forEach((s) => {
    out[`--ottili-dataviz-seq-${s.bucket}`] = s.fill;
    out[`--ottili-dataviz-seq-${s.bucket}-on`] = s.on;
  });
  return Object.freeze(out);
}

export interface ContrastAudit {
  readonly token: string;
  readonly against: string;
  readonly measured: number;
  readonly required: number;
  readonly passes: boolean;
}

/**
 * Measure a resolved theme, not the token graph.
 *
 * The token graph is checked once, in the contract module. This measures what a *particular*
 * theme under a *particular* appearance actually renders — which is the only measurement that
 * says anything about a re-seeded tenant palette, because the tenant never touched the graph.
 */
export function auditContrast(
  tokens: FoundationSurfaceTokenSet,
  resolved: ResolvedTheme,
): readonly ContrastAudit[] {
  const out: ContrastAudit[] = [];
  for (const role of tokens.colors) {
    const pair = role.contrast_pair;
    const required = role.min_contrast;
    if (pair === undefined || pair === null || required === undefined || required === null)
      continue;
    const own = resolved.colors[role.token];
    const against = resolved.colors[pair];
    if (own === undefined || against === undefined) continue;
    const measured = contrastRatio(own, against) ?? 0;
    out.push(
      Object.freeze({
        token: role.token,
        against: pair,
        measured,
        required,
        passes: measured >= required,
      }),
    );
  }
  return Object.freeze(out);
}

/** Resolve a theme from seeds, which is what a tenant preview does. */
export function resolveSeeded(
  themeId: string,
  appearance: Appearance,
  overrides: readonly { readonly ramp: string; readonly seed_srgb: string }[] = [],
): { readonly tokens: FoundationSurfaceTokenSet; readonly resolved: ResolvedTheme } {
  const seeds = seedsFor(themeId, overrides);
  const tokens = Object.freeze({
    ...PLATFORM_TOKENS,
    ramps: Object.freeze(seeds.map(rampFromSeed)),
  }) as FoundationSurfaceTokenSet;
  return { tokens, resolved: resolveTheme(tokens, themeId, appearance) };
}
