// @ottili/foundation-design — theme sets and theme knobs (root export)
//
// The customization model a company admin (and later a no-code theme builder) works with.
//
// A **theme set** is a named starting point: seeds for the colour ramps plus default values for
// the knobs. A **knob** is one closed choice — canvas tint, sidebar tone, radius, density, font,
// surface style, motion style — or one open value that is validated before it is applied (the accent colour,
// the brand panel image, the logo). Every knob resolves to tokens: an attribute on the themed
// element that the stylesheet maps onto other tokens, or custom properties computed here from the
// token graph. Nothing a knob does names a component, so a later design change edits the token
// mapping and every product follows.
//
// The contract this file promises (docs/foundation/TOKENS.md):
//   - knob ids and their values are stable; values may be added, never removed or renamed;
//   - every set, in light and dark, standard and high contrast, passes `auditContrast` with zero
//     failures (tests/design/theme-sets.test.mjs runs it);
//   - an arbitrary accent goes through the same auto-correction a re-seeded brand gets, so a
//     company colour never produces unreadable text.

import { auditContrast, resolveSeeded, cssVariables, type Appearance, type ContrastAudit, type Density, type ThemeMode } from './themes.js';

export type CanvasTint = 'default' | 'white' | 'beige' | 'subtle' | 'strong';
export type SidebarTone = 'light' | 'ink';
export type RadiusScale = 'sharp' | 'medium' | 'round';
export type FontChoice = 'inter' | 'system' | 'editorial';
export type SurfaceStyle = 'soft' | 'flat';
/**
 * How much the interface moves, as a brand choice: `standard` (DESIGN_BRIEF §6), `calm` (shorter,
 * fades without travel or press settle), `minimal` (colour changes only). A person's own reduced
 * motion preference always wins over every value.
 */
export type MotionStyle = 'standard' | 'calm' | 'minimal';

export interface ThemeImage {
  /** Same-origin path or https URL. `data:` and `javascript:` are refused by `normalizeThemeKnobs`. */
  readonly src: string;
  readonly alt: string;
}

export interface ThemeKnobs {
  /** Brand seed as `#rrggbb`, or null for the set's own brand colour. */
  readonly accent: string | null;
  readonly canvas: CanvasTint;
  readonly sidebar: SidebarTone;
  readonly radius: RadiusScale;
  readonly density: Density;
  readonly font: FontChoice;
  readonly surface: SurfaceStyle;
  readonly motion: MotionStyle;
  readonly brandPanel: ThemeImage | null;
  readonly logo: ThemeImage | null;
}

export interface ThemeSet {
  readonly id: string;
  readonly title_key: string;
  readonly description_key: string;
  /** Ramp seeds over the Ottili Standard seeds. A set may re-seed neutral and ink; a tenant may not. */
  readonly seeds: readonly { readonly ramp: string; readonly seed_srgb: string }[];
  /** A set that only makes sense in one mode or contrast pins it; null follows the user's preference. */
  readonly mode: ThemeMode | null;
  readonly contrast: 'standard' | 'high' | null;
  readonly knobs: ThemeKnobs;
  /** Swatches for a picker card: canvas, sidebar, brand, ink text. Presentation only. */
  readonly preview: readonly string[];
}

export const DEFAULT_THEME_KNOBS: ThemeKnobs = Object.freeze({
  accent: null,
  canvas: 'default',
  sidebar: 'light',
  radius: 'medium',
  density: 'comfortable',
  font: 'inter',
  surface: 'soft',
  motion: 'standard',
  brandPanel: null,
  logo: null,
});

const set = (
  id: string,
  seeds: ThemeSet['seeds'],
  knobs: Partial<ThemeKnobs>,
  preview: readonly string[],
  pinned: { mode?: ThemeMode; contrast?: 'standard' | 'high' } = {},
): ThemeSet =>
  Object.freeze({
    id,
    title_key: `foundation.theme.set.${id}`,
    description_key: `foundation.theme.set.${id}.description`,
    seeds: Object.freeze(seeds.map((s) => Object.freeze({ ...s }))),
    mode: pinned.mode ?? null,
    contrast: pinned.contrast ?? null,
    knobs: Object.freeze({ ...DEFAULT_THEME_KNOBS, ...knobs }),
    preview: Object.freeze([...preview]),
  });

/**
 * The published sets. Order is the picker's order.
 *
 * Seeds only move hue and chroma; lightness comes from the ladders, which is why a warm Paper
 * neutral or a deeper Ink navy cannot lower a contrast ratio the standard set passes.
 */
export const THEME_SETS: readonly ThemeSet[] = Object.freeze([
  set('ottili-standard', [], {}, ['#fafafb', '#ffffff', '#6d28d9', '#18181b']),
  // The Ottili product look the Console shipped with, as a set: the violet brand over a violet-grey
  // neutral. It used to be pinned token by token over the standard set, which made every other set
  // and dark mode inert in that product; as a set it is one choice among the others.
  set(
    'ottili-violet',
    [
      { ramp: 'brand', seed_srgb: '#674eb0' },
      { ramp: 'neutral', seed_srgb: '#78708f' },
      { ramp: 'ink', seed_srgb: '#2a2545' },
    ],
    {},
    ['#f1eff8', '#ece9f4', '#674eb0', '#201e2f'],
  ),
  set('ottili-dark', [], {}, ['#141418', '#0f0f12', '#7c3aed', '#ededf1'], { mode: 'dark' }),
  set(
    'ottili-paper',
    [
      { ramp: 'brand', seed_srgb: '#1f6b52' },
      { ramp: 'accent', seed_srgb: '#a3622a' },
      { ramp: 'neutral', seed_srgb: '#8a7a62' },
      { ramp: 'ink', seed_srgb: '#2f3b2c' },
    ],
    {},
    ['#f6f1e7', '#efe8da', '#1f6b52', '#2a2620'],
  ),
  set(
    'ottili-clean',
    [{ ramp: 'neutral', seed_srgb: '#69707d' }],
    { canvas: 'white' },
    ['#ffffff', '#f6f7f8', '#6d28d9', '#18181b'],
  ),
  // Ink pairs the platform's near-black sidebar with a lighter canvas.
  set('ottili-ink', [], { sidebar: 'ink', canvas: 'subtle' }, ['#f7f7f8', '#2c2c31', '#6d28d9', '#18181b']),
  set(
    'classic-saas',
    [{ ramp: 'neutral', seed_srgb: '#6b7280' }],
    { canvas: 'subtle', radius: 'sharp', font: 'system', surface: 'flat' },
    ['#f9fafb', '#ffffff', '#6d28d9', '#111827'],
  ),
  set('high-contrast', [], {}, ['#ffffff', '#ffffff', '#1e40af', '#000000'], { contrast: 'high' }),
]);

export function themeSet(id: string): ThemeSet | undefined {
  return THEME_SETS.find((candidate) => candidate.id === id);
}

/* ------------------------------------------------------------------------------ the schema */

export type ThemeKnobKind = 'enum' | 'color' | 'image';

export interface ThemeKnobDescriptor {
  readonly id: keyof ThemeKnobs;
  readonly kind: ThemeKnobKind;
  /** Closed values for `enum`; empty for open values. */
  readonly values: readonly string[];
  readonly default: string | null;
  /** The attribute the knob writes on the themed element, or null when it writes properties. */
  readonly attribute: string | null;
  readonly label_key: string;
  /** The token families the knob is allowed to move. A no-code builder shows these as "affects". */
  readonly tokens: readonly string[];
}

const knob = (
  id: keyof ThemeKnobs,
  kind: ThemeKnobKind,
  values: readonly string[],
  attribute: string | null,
  tokens: readonly string[],
): ThemeKnobDescriptor =>
  Object.freeze({
    id,
    kind,
    values: Object.freeze([...values]),
    default: (DEFAULT_THEME_KNOBS[id] as string | null) ?? null,
    attribute,
    label_key: `foundation.theme.knob.${id}`,
    tokens: Object.freeze([...tokens]),
  });

/**
 * Every knob, machine-readable. This array is the schema a theme builder renders its form from;
 * TOKENS.md documents the same list for people.
 */
export const THEME_KNOBS: readonly ThemeKnobDescriptor[] = Object.freeze([
  knob('accent', 'color', [], null, ['color.fill.brand*', 'color.text.brand', 'color.text.active', 'color.border.brand', 'color.focus.ring', 'color.surface.selected', 'color.surface.active']),
  knob('canvas', 'enum', ['default', 'white', 'beige', 'subtle', 'strong'], 'data-ottili-canvas', ['color.surface.canvas', 'color.surface.zone', 'color.surface.sidebar', 'color.surface.band', 'canvas-image']),
  knob('sidebar', 'enum', ['light', 'ink'], 'data-ottili-sidebar', ['sidebar-*']),
  knob('radius', 'enum', ['sharp', 'medium', 'round'], 'data-ottili-radius', ['radius.*']),
  knob('density', 'enum', ['compact', 'comfortable', 'spacious'], 'data-ottili-density', ['space.*', 'size.*']),
  knob('font', 'enum', ['inter', 'system', 'editorial'], 'data-ottili-font', ['font-sans', 'font-heading']),
  knob('surface', 'enum', ['soft', 'flat'], 'data-ottili-surface', ['elevation.*', 'canvas-image', 'card-border']),
  knob('motion', 'enum', ['standard', 'calm', 'minimal'], 'data-ottili-motion-style', ['motion.*', 'entrance-offsets', 'press-settle']),
  knob('brandPanel', 'image', [], null, []),
  knob('logo', 'image', [], null, []),
]);

/* ---------------------------------------------------------------------------- application */

const HEX = /^#[0-9a-f]{6}$/i;

/** A same-origin path or an https URL; nothing that can carry script or inline data. */
function safeImage(value: unknown): ThemeImage | null {
  if (value === null || typeof value !== 'object') return null;
  const { src, alt } = value as { src?: unknown; alt?: unknown };
  if (typeof src !== 'string' || typeof alt !== 'string') return null;
  if (!(src.startsWith('/') && !src.startsWith('//')) && !src.startsWith('https://')) return null;
  return Object.freeze({ src, alt });
}

export interface ThemeKnobFinding {
  readonly knob: string;
  readonly code: 'unknown_knob' | 'invalid_value';
}

/**
 * Read knobs from untrusted input (a stored draft, a URL, an import), falling back to the set's
 * defaults. Unknown keys and invalid values are reported, never applied.
 */
export function normalizeThemeKnobs(
  input: unknown,
  setId = 'ottili-standard',
): { readonly knobs: ThemeKnobs; readonly findings: readonly ThemeKnobFinding[] } {
  const base = (themeSet(setId) ?? THEME_SETS[0]!).knobs;
  const out: Record<string, unknown> = { ...base };
  const findings: ThemeKnobFinding[] = [];
  if (input !== null && typeof input === 'object') {
    for (const [raw, value] of Object.entries(input as Record<string, unknown>)) {
      // The draft contract spells knobs in snake_case (`brand_panel`); accept both spellings.
      const key = raw.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());
      const descriptor = THEME_KNOBS.find((d) => d.id === key);
      if (descriptor === undefined) {
        findings.push({ knob: raw, code: 'unknown_knob' });
        continue;
      }
      if (value === null && descriptor.kind !== 'enum') {
        out[key] = null;
      } else if (descriptor.kind === 'enum' && typeof value === 'string' && descriptor.values.includes(value)) {
        out[key] = value;
      } else if (descriptor.kind === 'color' && typeof value === 'string' && HEX.test(value)) {
        out[key] = value.toLowerCase();
      } else if (descriptor.kind === 'image' && safeImage(value) !== null) {
        out[key] = safeImage(value);
      } else {
        findings.push({ knob: raw, code: 'invalid_value' });
      }
    }
  }
  return Object.freeze({ knobs: Object.freeze(out) as unknown as ThemeKnobs, findings: Object.freeze(findings) });
}

/**
 * Knobs in the shape the customization draft stores them (`theme_knobs` in
 * foundation-customization.v2): snake_case keys, every knob present. `normalizeThemeKnobs` reads
 * this shape back.
 */
export function draftThemeKnobs(knobs: ThemeKnobs): Readonly<Record<string, unknown>> {
  const out: Record<string, unknown> = {};
  for (const descriptor of THEME_KNOBS) {
    out[descriptor.id.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)] = knobs[descriptor.id];
  }
  return Object.freeze(out);
}

/**
 * The attributes a themed element carries. Written on `<html>` for a whole product, or on any
 * element for a scoped preview; the stylesheet resolves all of them without JavaScript.
 * Values equal to the platform default are omitted, so the attribute set stays short.
 */
export function themeKnobAttributes(setId: string, knobs: ThemeKnobs): Readonly<Record<string, string>> {
  const out: Record<string, string> = { 'data-ottili-set': themeSet(setId)?.id ?? 'ottili-standard' };
  for (const descriptor of THEME_KNOBS) {
    if (descriptor.attribute === null) continue;
    const value = knobs[descriptor.id] as string;
    if (descriptor.id === 'density' || value !== descriptor.default) out[descriptor.attribute] = value;
  }
  return Object.freeze(out);
}

/** The appearance a set pins, merged over the user's own. */
export function appearanceForSet(setId: string, appearance: Appearance, knobs?: ThemeKnobs): Appearance {
  const chosen = themeSet(setId);
  return Object.freeze({
    ...appearance,
    mode: chosen?.mode ?? appearance.mode,
    contrast: chosen?.contrast ?? appearance.contrast,
    density: knobs?.density ?? appearance.density,
  });
}

/** Tokens a re-seeded accent may move; surfaces, text and status colours never follow the accent. */
const ACCENT_TOKEN = /^--ottili-color-(fill-brand(-[a-z]+)?|text-brand|text-active|border-brand|focus-ring|surface-selected|surface-active)$/;

/**
 * Custom properties for a company accent, resolved and contrast-corrected from the token graph
 * under the given set and appearance. Apply them with `style.setProperty` (CSP-safe); an empty
 * object means "no accent override".
 */
export function accentProperties(
  setId: string,
  accent: string | null,
  appearance: Appearance,
): Readonly<Record<string, string>> {
  if (accent === null || !HEX.test(accent)) return Object.freeze({});
  const chosen = themeSet(setId) ?? THEME_SETS[0]!;
  const seeds = [...chosen.seeds.filter((s) => s.ramp !== 'brand'), { ramp: 'brand', seed_srgb: accent }];
  const { resolved } = resolveSeeded('ottili-standard', appearanceForSet(setId, appearance), seeds);
  const out: Record<string, string> = {};
  for (const [name, value] of Object.entries(cssVariables(resolved))) if (ACCENT_TOKEN.test(name)) out[name] = value;
  return Object.freeze(out);
}

/* ---------------------------------------------------------------------------------- audit */

export interface ThemeSetAudit {
  readonly set: string;
  readonly appearance: { readonly mode: ThemeMode; readonly contrast: 'standard' | 'high' };
  readonly failures: readonly ContrastAudit[];
}

/**
 * Measure a set (optionally with an accent) in light and dark, standard and high contrast. The
 * picker shows the failures; the build refuses to ship a set that has any.
 */
export function auditThemeSet(setId: string, accent: string | null = null, base: Appearance): readonly ThemeSetAudit[] {
  const chosen = themeSet(setId) ?? THEME_SETS[0]!;
  const seeds = accent === null ? chosen.seeds : [...chosen.seeds.filter((s) => s.ramp !== 'brand'), { ramp: 'brand', seed_srgb: accent }];
  const out: ThemeSetAudit[] = [];
  for (const mode of ['light', 'dark'] as const) {
    for (const contrast of ['standard', 'high'] as const) {
      const appearance = { ...base, mode, contrast };
      const { tokens, resolved } = resolveSeeded('ottili-standard', appearance, seeds);
      out.push(
        Object.freeze({
          set: chosen.id,
          appearance: Object.freeze({ mode, contrast }),
          failures: Object.freeze(auditContrast(tokens, resolved).filter((a) => !a.passes)),
        }),
      );
    }
  }
  return Object.freeze(out);
}
