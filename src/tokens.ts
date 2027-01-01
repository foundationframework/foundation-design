// @ottili/foundation-design — subpath "./tokens"
//
// The token graph and the colour mathematics under it.
//
// Every ramp in this system is generated from one seed by one function. That is not a shortcut:
// it is the reason a tenant re-seed and a platform palette are the same object. If the platform
// wrote its ramps by hand and tenants generated theirs, the two would drift, and the drift would
// show up as a tenant whose "danger" step 600 is legible while the platform's is not — a
// difference nobody chose and nobody could review.
//
// Ramp interpolation runs in OKLab rather than sRGB. An sRGB midpoint between a saturated hue
// and white swings through a muddy, desaturated middle, and the steps a designer then hand-fixes
// are exactly the steps a re-seed would undo.

import type {
  FoundationSurfaceColorRole,
  FoundationSurfaceDatavizSeries,
  FoundationSurfaceDimensionRole,
  FoundationSurfaceElevationRole,
  FoundationSurfaceFocusRole,
  FoundationSurfaceLayerRole,
  FoundationSurfaceMotionRole,
  FoundationSurfacePaletteRamp,
  FoundationSurfaceStatusRole,
  FoundationSurfaceTokenSet,
  FoundationSurfaceTypeRole,
} from '@ottili/foundation-contracts/design';

export const MODULE_ID = 'ottili.foundation.design/tokens' as const;

// --------------------------------------------------------------------------------- colour space

const clamp01 = (n: number): number => (n < 0 ? 0 : n > 1 ? 1 : n);

function srgbToLinear(c: number): number {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function linearToSrgb(c: number): number {
  return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
}

export interface Oklab {
  readonly L: number;
  readonly a: number;
  readonly b: number;
}

export function hexToOklab(hex: string): Oklab {
  if (typeof hex !== 'string') {
    throw new TypeError('hexToOklab expects a string, received ' + typeof hex);
  }
  const match = /^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.exec(hex);
  if (match === null) {
    throw new TypeError(
      'hexToOklab expects a 3- or 6-digit #RRGGBB hex string, received ' + JSON.stringify(hex),
    );
  }
  // `match[1]` is typed `string | undefined` under noUncheckedIndexedAccess; the null check
  // above proves it is present, and the regex guarantees exactly one capture group.
  const raw: string = match[1]!;
  const body: string = raw.length === 3
    ? raw.split('').map((c) => c + c).join('')
    : raw;
  const r = srgbToLinear(Number.parseInt(body.slice(0, 2), 16) / 255);
  const g = srgbToLinear(Number.parseInt(body.slice(2, 4), 16) / 255);
  const b = srgbToLinear(Number.parseInt(body.slice(4, 6), 16) / 255);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return {
    L: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  };
}

/**
 * OKLab back to a six-digit sRGB literal.
 *
 * Out-of-gamut components are clamped per channel rather than chroma-reduced. Clamping shifts a
 * hue slightly; chroma reduction would need an iterative search, and a search makes the ramp
 * generator's output depend on a convergence threshold — which is a number nobody would review
 * and everybody's digests would depend on.
 */
export function oklabToHex(colour: Oklab): string {
  const l = Math.pow(colour.L + 0.3963377774 * colour.a + 0.2158037573 * colour.b, 3);
  const m = Math.pow(colour.L - 0.1055613458 * colour.a - 0.0638541728 * colour.b, 3);
  const s = Math.pow(colour.L - 0.0894841775 * colour.a - 1.291485548 * colour.b, 3);
  const r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const bb = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;
  const to = (v: number): string =>
    Math.round(clamp01(linearToSrgb(clamp01(v))) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${to(r)}${to(g)}${to(bb)}`;
}

/**
 * The step ladder.
 *
 * Thirteen steps, with the lightness targets chosen so that 600-on-0 and 0-on-600 both clear
 * 4.5:1 for every hue this system seeds, and 300 is light enough to be a border on a white
 * surface without reading as a fill. The chroma curve peaks in the middle because a near-white
 * step at full chroma looks tinted rather than neutral, and a near-black one looks muddy.
 */
export const RAMP_STEPS: readonly {
  readonly step: number;
  readonly lightness: number;
  readonly chroma: number;
}[] = Object.freeze([
  // Step 0 is pure white (v1): cards are the only white surface and must be exactly white.
  { step: 0, lightness: 1.0, chroma: 0 },
  { step: 25, lightness: 0.985, chroma: 0.08 },
  { step: 50, lightness: 0.972, chroma: 0.16 },
  { step: 100, lightness: 0.945, chroma: 0.3 },
  { step: 200, lightness: 0.895, chroma: 0.5 },
  { step: 300, lightness: 0.83, chroma: 0.7 },
  { step: 400, lightness: 0.745, chroma: 0.9 },
  { step: 500, lightness: 0.655, chroma: 1.0 },
  { step: 600, lightness: 0.565, chroma: 1.0 },
  { step: 700, lightness: 0.475, chroma: 0.92 },
  { step: 800, lightness: 0.385, chroma: 0.78 },
  { step: 900, lightness: 0.29, chroma: 0.6 },
  { step: 1000, lightness: 0.17, chroma: 0.4 },
]);

/**
 * The surface ladder (v1), used by the neutral and ink ramps only.
 *
 * The token graph layers four surfaces (canvas, zone, card, band) in both modes, and the
 * default ladder has one step between near-white and the first visible tint. This ladder spends
 * its fourteen steps (the contract's maximum) where surfaces live: five near-white tints for light
 * mode, four deep tints for dark mode, and the text and border steps in between. Hue and chroma
 * still come from the seed, exactly as in `RAMP_STEPS`.
 */
export const SURFACE_STEPS: readonly {
  readonly step: number;
  readonly lightness: number;
  readonly chroma: number;
}[] = Object.freeze([
  // The contract allows these fourteen step labels and no others; on this ladder they name
  // surfaces rather than the default lightness of the same label.
  { step: 0, lightness: 1.0, chroma: 0 }, //       card (L2)
  { step: 25, lightness: 0.978, chroma: 0.12 }, // band inside a card (L3)
  { step: 50, lightness: 0.966, chroma: 0.18 }, // hover
  { step: 100, lightness: 0.956, chroma: 0.24 }, // canvas (L0)
  { step: 200, lightness: 0.94, chroma: 0.3 }, //  zone, sidebar (L1)
  { step: 300, lightness: 0.915, chroma: 0.4 }, // hairline
  { step: 400, lightness: 0.83, chroma: 0.7 },
  { step: 500, lightness: 0.6, chroma: 1.0 }, //   control border (3:1 on a card)
  { step: 600, lightness: 0.475, chroma: 0.92 }, // muted text
  { step: 700, lightness: 0.385, chroma: 0.78 }, // secondary text
  { step: 800, lightness: 0.335, chroma: 0.7 }, // dark: hover, hairline
  { step: 900, lightness: 0.29, chroma: 0.6 }, //  dark: card
  { step: 950, lightness: 0.245, chroma: 0.55 }, // dark: zone, sidebar, band; light: ink text
  { step: 1000, lightness: 0.205, chroma: 0.5 }, // dark: canvas
]);

export interface RampSeed {
  readonly name: string;
  readonly role: FoundationSurfacePaletteRamp['role'];
  readonly reseedable: boolean;
  readonly seed: string;
  /** Which lightness ladder the ramp uses. Absent means `RAMP_STEPS`. */
  readonly ladder?: 'surface';
}

/**
 * Generate a full ramp from one seed.
 *
 * The seed's hue and chroma are preserved; its lightness is discarded. That is deliberate — a
 * tenant that pastes a very dark brand colour should get a usable ramp, not a ramp whose light
 * steps are all the same near-black. The seed says which hue and how saturated; the ladder says
 * how light. Two seeds on the same hue but with different chroma therefore produce different
 * ramps, which is the intended behaviour: a muted brand should stay muted.
 */
export function rampFromSeed(seed: RampSeed): FoundationSurfacePaletteRamp {
  const base = hexToOklab(seed.seed);
  const chroma = Math.sqrt(base.a * base.a + base.b * base.b);
  const hueA = chroma === 0 ? 0 : base.a / chroma;
  const hueB = chroma === 0 ? 0 : base.b / chroma;
  return Object.freeze({
    name: seed.name,
    role: seed.role,
    reseedable: seed.reseedable,
    steps: Object.freeze(
      (seed.ladder === 'surface' ? SURFACE_STEPS : RAMP_STEPS).map((s) =>
        Object.freeze({
          step: s.step,
          srgb: oklabToHex({
            L: s.lightness,
            a: hueA * chroma * s.chroma,
            b: hueB * chroma * s.chroma,
          }),
        }),
      ),
    ),
  }) as FoundationSurfacePaletteRamp;
}

/**
 * The platform's own seeds.
 *
 * `brand` and `accent` are re-seedable; the rest are not. A tenant may not re-seed `danger`,
 * because a destructive action that renders in the tenant's calm corporate green is not a brand
 * decision, it is a safety decision made by someone who was choosing a logo colour.
 */
export const PLATFORM_SEEDS: readonly RampSeed[] = Object.freeze([
  // The Ottili kit: the Ottili violet on neutral (zinc) surfaces; "ink" is a near-black neutral.
  { name: 'brand', role: 'brand', reseedable: true, seed: '#6d28d9' },
  { name: 'accent', role: 'accent', reseedable: true, seed: '#7c3aed' },
  { name: 'neutral', role: 'neutral', reseedable: false, seed: '#71717a', ladder: 'surface' },
  { name: 'ink', role: 'neutral', reseedable: false, seed: '#3f3f46', ladder: 'surface' },
  { name: 'success', role: 'success', reseedable: false, seed: '#16a34a' },
  { name: 'warning', role: 'warning', reseedable: false, seed: '#f59e0b' },
  { name: 'danger', role: 'danger', reseedable: false, seed: '#ef4444' },
  { name: 'informative', role: 'informative', reseedable: false, seed: '#1d5fd1' },
  // Semantic tint hues for KPI tiles: violet "insight" and peach "attention". Never the accent.
  { name: 'insight', role: 'dataviz', reseedable: false, seed: '#7c3aed' },
  { name: 'attention', role: 'dataviz', reseedable: false, seed: '#f97316' },
  // The categorical chart palette: eight hues that stay distinguishable under the common colour
  // vision deficiencies (Okabe-Ito order, tuned for the ramp ladder), plus dash and marker.
  { name: 'viz', role: 'dataviz', reseedable: false, seed: '#2f6fe0' },
  { name: 'viz2', role: 'dataviz', reseedable: false, seed: '#e69f00' },
  { name: 'viz3', role: 'dataviz', reseedable: false, seed: '#009e73' },
  { name: 'viz4', role: 'dataviz', reseedable: false, seed: '#cc79a7' },
  { name: 'viz5', role: 'dataviz', reseedable: false, seed: '#56b4e9' },
  { name: 'viz6', role: 'dataviz', reseedable: false, seed: '#d55e00' },
  { name: 'viz7', role: 'dataviz', reseedable: false, seed: '#8b5cf6' },
  { name: 'viz8', role: 'dataviz', reseedable: false, seed: '#64748b' },
]);

const colour = (
  token: string,
  purpose: FoundationSurfaceColorRole['purpose'],
  light: string,
  dark: string,
  pair: string | null = null,
  min: number | null = null,
): FoundationSurfaceColorRole =>
  Object.freeze({
    token,
    light,
    dark,
    purpose,
    contrast_pair: pair,
    min_contrast: min,
  }) as FoundationSurfaceColorRole;

/** Which steps a status pill reads: fill (light, dark), text (light, dark), dot (light, dark). */
interface PillSteps {
  readonly fill: readonly [number, number];
  readonly text: readonly [number, number];
  readonly dot: readonly [number, number];
}
const STANDARD_PILL: PillSteps = { fill: [50, 900], text: [800, 200], dot: [600, 400] };
/** The neutral pill reads the surface ladder, which has different steps. */
const SURFACE_PILL: PillSteps = { fill: [200, 800], text: [700, 300], dot: [500, 400] };

/** A status pill family: pastel fill, readable text on it, and the dot. */
function statusPill(name: string, ramp: string, steps: PillSteps = STANDARD_PILL): FoundationSurfaceColorRole[] {
  return [
    colour(`color.status.${name}.fill`, 'fill', `ramp.${ramp}.${steps.fill[0]}`, `ramp.${ramp}.${steps.fill[1]}`),
    colour(`color.status.${name}.text`, 'text', `ramp.${ramp}.${steps.text[0]}`, `ramp.${ramp}.${steps.text[1]}`, `color.status.${name}.fill`, 4.5),
    colour(`color.status.${name}.dot`, 'fill', `ramp.${ramp}.${steps.dot[0]}`, `ramp.${ramp}.${steps.dot[1]}`),
  ];
}

/** A KPI tint: the tile wash, the icon tile, and the icon on it. */
function tint(name: string, ramp: string): FoundationSurfaceColorRole[] {
  return [
    colour(`color.tint.${name}`, 'surface', `ramp.${ramp}.50`, `ramp.${ramp}.1000`),
    colour(`color.tint.${name}-strong`, 'surface', `ramp.${ramp}.100`, `ramp.${ramp}.900`),
    colour(`color.tint.${name}-ink`, 'text', `ramp.${ramp}.700`, `ramp.${ramp}.200`, `color.tint.${name}-strong`, 3),
  ];
}

/** An entity tile: a saturated square with white initials. */
function entity(index: number, ramp: string, steps: readonly [number, number] = [700, 800]): FoundationSurfaceColorRole[] {
  return [
    colour(`color.entity.${index}.fill`, 'fill', `ramp.${ramp}.${steps[0]}`, `ramp.${ramp}.${steps[1]}`),
    colour(`color.entity.${index}.text`, 'text', 'ramp.neutral.0', 'ramp.neutral.0', `color.entity.${index}.fill`, 4.5),
  ];
}

/**
 * The semantic colour roles.
 *
 * Every text and border role names the surface it must be legible on and the ratio it owes. The
 * pairs are what the contrast gate measures; a role with no pair is a fill nothing sits on, and
 * there are deliberately very few of those.
 */
export const COLOR_ROLES: readonly FoundationSurfaceColorRole[] = Object.freeze([
  // ---- surfaces: the four layers (DESIGN_BRIEF §2.1) --------------------------------------
  // L0 canvas: a faint neutral underlay.
  colour('color.surface.canvas', 'surface', 'ramp.neutral.100', 'ramp.neutral.1000'),
  // L2 card: the only pure white surface.
  colour('color.surface.raised', 'surface', 'ramp.neutral.0', 'ramp.neutral.900'),
  colour('color.surface.sunken', 'surface', 'ramp.neutral.50', 'ramp.neutral.950'),
  colour('color.surface.overlay', 'overlay', 'ramp.neutral.0', 'ramp.neutral.900'),
  colour('color.surface.inverse', 'surface', 'ramp.ink.950', 'ramp.neutral.25'),
  colour('color.surface.selected', 'surface', 'ramp.brand.50', 'ramp.brand.1000'),
  colour('color.surface.hover', 'surface', 'ramp.neutral.50', 'ramp.neutral.800'),
  // L1 zones and the sidebar: the second tint step.
  colour('color.surface.zone', 'surface', 'ramp.neutral.200', 'ramp.neutral.950'),
  colour('color.surface.sidebar', 'surface', 'ramp.neutral.200', 'ramp.neutral.950'),
  // L3 inside a card: header bands, toolbar strips, footer bands.
  colour('color.surface.band', 'surface', 'ramp.neutral.25', 'ramp.neutral.950'),
  // The optional near-black sidebar ("ink" tone).
  colour('color.surface.ink', 'surface', 'ramp.ink.900', 'ramp.ink.1000'),
  colour('color.surface.ink-active', 'surface', 'ramp.ink.700', 'ramp.ink.800'),
  // The active navigation pill and the selected-row tint: the accent, softened.
  colour('color.surface.active', 'surface', 'ramp.brand.100', 'ramp.brand.900'),

  // ---- text -------------------------------------------------------------------------------
  colour('color.text.primary', 'text', 'ramp.ink.950', 'ramp.neutral.25', 'color.surface.canvas', 4.5),
  colour('color.text.secondary', 'text', 'ramp.neutral.700', 'ramp.neutral.300', 'color.surface.canvas', 4.5),
  colour('color.text.muted', 'text', 'ramp.neutral.600', 'ramp.neutral.400', 'color.surface.zone', 4.5),
  colour('color.text.inverse', 'text', 'ramp.neutral.0', 'ramp.ink.950', 'color.surface.inverse', 4.5),
  colour('color.text.brand', 'text', 'ramp.brand.700', 'ramp.brand.200', 'color.surface.canvas', 4.5),
  colour('color.text.success', 'text', 'ramp.success.800', 'ramp.success.200', 'color.surface.canvas', 4.5),
  colour('color.text.warning', 'text', 'ramp.warning.900', 'ramp.warning.200', 'color.surface.canvas', 4.5),
  colour('color.text.danger', 'text', 'ramp.danger.800', 'ramp.danger.200', 'color.surface.canvas', 4.5),
  colour('color.text.informative', 'text', 'ramp.informative.800', 'ramp.informative.200', 'color.surface.canvas', 4.5),
  colour('color.text.on-fill', 'text', 'ramp.neutral.0', 'ramp.neutral.0', 'color.fill.brand', 4.5),
  colour('color.text.on-ink', 'text', 'ramp.neutral.25', 'ramp.neutral.25', 'color.surface.ink', 4.5),
  colour('color.text.on-ink-muted', 'text', 'ramp.neutral.300', 'ramp.neutral.400', 'color.surface.ink', 4.5),
  colour('color.text.active', 'text', 'ramp.brand.700', 'ramp.brand.200', 'color.surface.active', 4.5),

  // ---- borders ----------------------------------------------------------------------------
  // The hairline every card and divider uses. Decorative: a floor of 1.
  colour('color.border.subtle', 'border', 'ramp.neutral.300', 'ramp.neutral.800', 'color.surface.canvas', 1),
  // A control's own boundary (inputs, selects): 3:1 against the card it sits on (WCAG 1.4.11).
  colour('color.border.default', 'border', 'ramp.neutral.500', 'ramp.neutral.400', 'color.surface.raised', 3),
  colour('color.border.control', 'border', 'ramp.neutral.500', 'ramp.neutral.400', 'color.surface.raised', 3),
  colour('color.border.strong', 'border', 'ramp.neutral.600', 'ramp.neutral.400', 'color.surface.canvas', 3),
  colour('color.border.brand', 'border', 'ramp.brand.600', 'ramp.brand.400', 'color.surface.canvas', 3),
  colour('color.border.danger', 'border', 'ramp.danger.700', 'ramp.danger.400', 'color.surface.canvas', 3),

  // ---- fills ------------------------------------------------------------------------------
  colour('color.fill.brand', 'fill', 'ramp.brand.600', 'ramp.brand.600'),
  colour('color.fill.brand-hover', 'fill', 'ramp.brand.700', 'ramp.brand.500'),
  colour('color.fill.neutral', 'fill', 'ramp.neutral.200', 'ramp.neutral.800'),
  colour('color.fill.success', 'fill', 'ramp.success.700', 'ramp.success.700'),
  colour('color.fill.warning', 'fill', 'ramp.warning.800', 'ramp.warning.800'),
  colour('color.fill.danger', 'fill', 'ramp.danger.700', 'ramp.danger.700'),
  colour('color.fill.informative', 'fill', 'ramp.informative.700', 'ramp.informative.700'),
  colour('color.fill.success-subtle', 'fill', 'ramp.success.50', 'ramp.success.1000'),
  colour('color.fill.warning-subtle', 'fill', 'ramp.warning.50', 'ramp.warning.1000'),
  colour('color.fill.danger-subtle', 'fill', 'ramp.danger.50', 'ramp.danger.1000'),
  colour('color.fill.informative-subtle', 'fill', 'ramp.informative.50', 'ramp.informative.1000'),
  colour('color.overlay.scrim', 'overlay', 'ramp.ink.950', 'ramp.ink.1000'),

  // ---- focus ------------------------------------------------------------------------------
  colour('color.focus.ring', 'focus', 'ramp.brand.600', 'ramp.brand.300', 'color.surface.canvas', 3),
  colour('color.focus.ring-inverse', 'focus', 'ramp.neutral.0', 'ramp.ink.950', 'color.surface.inverse', 3),

  // ---- status pills: five semantic families, dark text on pastel (DESIGN_BRIEF §2.3) ---------
  ...statusPill('neutral', 'neutral', SURFACE_PILL),
  ...statusPill('info', 'informative'),
  ...statusPill('success', 'success'),
  ...statusPill('warning', 'warning'),
  ...statusPill('danger', 'danger'),

  // ---- KPI tints: semantic hues, never the accent -------------------------------------------
  ...tint('info', 'informative'),
  ...tint('insight', 'insight'),
  ...tint('success', 'success'),
  ...tint('attention', 'attention'),

  // ---- entity tiles: eight deterministic initials colours, white text on each, AA --------------
  ...entity(0, 'informative'),
  ...entity(1, 'insight'),
  ...entity(2, 'success'),
  ...entity(3, 'danger'),
  ...entity(4, 'attention'),
  ...entity(5, 'ink', [600, 700]),
  ...entity(6, 'viz4'),
  ...entity(7, 'viz3'),
]);

const type = (
  token: string,
  size: number,
  line: number,
  weight: number,
  tracking: number | null = null,
): FoundationSurfaceTypeRole =>
  Object.freeze({
    token,
    size_px: size,
    line_height_px: line,
    weight,
    tracking_milli_em: tracking,
  }) as FoundationSurfaceTypeRole;

/** The type ladder read off the supplied Rooke and Flows specimen sheets. */
export const TYPE_ROLES: readonly FoundationSurfaceTypeRole[] = Object.freeze([
  // v1 scale 12/13/14/16/18/20/24/30/36 (DESIGN_BRIEF §2.4). Content never below 13 px,
  // secondary text never below 12 px, so caption and overline are 12 now, not 11 and 10.
  type('type.display', 36, 44, 700, -22),
  type('type.h1', 30, 38, 700, -20),
  type('type.h2', 20, 28, 650, -12),
  type('type.h3', 18, 26, 650, -8),
  type('type.h4', 16, 24, 600, -4),
  type('type.body-large', 16, 24, 400),
  type('type.body', 14, 20, 400),
  type('type.label', 13, 18, 500),
  type('type.small', 13, 18, 400),
  type('type.caption', 12, 16, 400),
  type('type.overline', 12, 16, 600, 40),
  type('type.metric', 30, 36, 700, -20),
  type('type.mono', 13, 20, 400),
]);

const dimension = (
  token: string,
  compact: number,
  comfortable: number,
  spacious: number,
): FoundationSurfaceDimensionRole =>
  Object.freeze({
    token,
    per_density: Object.freeze({ compact, comfortable, spacious }),
  }) as FoundationSurfaceDimensionRole;

/**
 * Spacing, per density.
 *
 * Density is not a font-size multiplier. `space.row` shrinks by a third from spacious to
 * compact while `space.gutter` barely moves, because a compact table wants tighter rows and the
 * same page margins — scaling everything by one factor produces a compact mode that looks like a
 * zoomed-out screenshot.
 */
export const SPACE_ROLES: readonly FoundationSurfaceDimensionRole[] = Object.freeze([
  dimension('space.none', 0, 0, 0),
  dimension('space.hair', 2, 2, 4),
  dimension('space.tight', 4, 4, 6),
  dimension('space.snug', 6, 8, 10),
  dimension('space.base', 10, 12, 16),
  dimension('space.loose', 14, 16, 20),
  dimension('space.section', 20, 24, 32),
  dimension('space.page', 24, 32, 40),
  dimension('space.gutter', 20, 24, 28),
  dimension('space.row', 8, 12, 18),
  dimension('space.control-height', 32, 36, 44),
  dimension('space.touch-target', 44, 44, 48),
  // v1: card padding (DESIGN_BRIEF §2.2) and the table row height of the TableCard pattern.
  dimension('space.card', 16, 20, 24),
  dimension('space.table-row', 40, 48, 56),
  // The 4 px grid by index. Older rules read --ottili-space-3 and -4, which nothing declared.
  dimension('space.3', 12, 12, 12),
  dimension('space.4', 16, 16, 16),
]);

/**
 * Radii, per density.
 *
 * There is deliberately no `radius.pill` token. A pill is a shape, not a length: encoding it as
 * a very large number puts a sentinel inside a numeric scale, and every consumer then needs to
 * know that one member of the scale is not a measurement. The DOM renderer expresses a pill with
 * its own rule; the terminal renderer has no radii at all.
 */
export const RADIUS_ROLES: readonly FoundationSurfaceDimensionRole[] = Object.freeze([
  dimension('radius.none', 0, 0, 0),
  dimension('radius.sm', 6, 6, 8),
  dimension('radius.md', 8, 8, 10),
  dimension('radius.lg', 12, 12, 14),
  dimension('radius.xl', 16, 18, 20),
  dimension('radius.2xl', 20, 24, 28),
  // The kit's named radii: a control is 8, a card is 12. The radius knob
  // (sharp, medium, round) remaps these two in the stylesheet.
  dimension('radius.control', 8, 8, 10),
  dimension('radius.card', 12, 12, 14),
]);

const elevation = (
  token: string,
  level: number,
  light: string,
  dark: string,
): FoundationSurfaceElevationRole =>
  Object.freeze({
    token,
    level,
    shadow_light: light,
    shadow_dark: dark,
  }) as FoundationSurfaceElevationRole;

export const ELEVATION_ROLES: readonly FoundationSurfaceElevationRole[] = Object.freeze([
  elevation('elevation.none', 0, 'none', 'none'),
  // Level 1, the card: a hairline-adjacent contact shadow plus a soft ambient one.
  elevation(
    'elevation.ambient',
    1,
    '0 1px 2px rgba(16,16,24,0.05)',
    '0 1px 2px rgba(0,0,0,0.4)',
  ),
  elevation(
    'elevation.raised',
    2,
    '0 1px 2px rgba(16,16,24,0.05)',
    '0 1px 2px rgba(0,0,0,0.4)',
  ),
  // Level 2, popovers and menus.
  elevation(
    'elevation.floating',
    3,
    '0 4px 12px -2px rgba(16,16,24,0.08), 0 2px 4px -2px rgba(16,16,24,0.05)',
    '0 6px 16px -4px rgba(0,0,0,0.5)',
  ),
  // Level 3, dialogs and the command palette.
  elevation(
    'elevation.overlay',
    4,
    '0 16px 40px -12px rgba(16,16,24,0.22), 0 4px 12px -4px rgba(16,16,24,0.08)',
    '0 20px 48px -12px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,255,255,0.04)',
  ),
]);

const motion = (
  token: string,
  duration: number,
  easing: FoundationSurfaceMotionRole['easing'],
  reduced: FoundationSurfaceMotionRole['reduced_motion'],
  reason: string | null = null,
): FoundationSurfaceMotionRole =>
  Object.freeze({
    token,
    duration_ms: duration,
    easing,
    reduced_motion: reduced,
    keep_reason: reason,
  }) as FoundationSurfaceMotionRole;

export const MOTION_ROLES: readonly FoundationSurfaceMotionRole[] = Object.freeze([
  motion(
    'motion.instant',
    0,
    'linear',
    'keep',
    'zero duration is not motion; the token exists so a caller can name "no transition" rather than omit one',
  ),
  // v1 durations 90 / 140 / 220 / 320 ms (DESIGN_BRIEF §6).
  motion(
    'motion.tint',
    90,
    'standard',
    'keep',
    'a colour cross-fade with no positional change; nothing travels, so nothing triggers vestibular discomfort',
  ),
  motion('motion.fast', 140, 'decelerate', 'shorten'),
  motion('motion.normal', 220, 'standard', 'disable'),
  motion('motion.slow', 320, 'standard', 'disable'),
  motion('motion.enter', 220, 'decelerate', 'disable'),
  motion('motion.exit', 140, 'accelerate', 'disable'),
  motion('motion.spinner', 900, 'linear', 'disable'),
]);

export const FOCUS_ROLES: readonly FoundationSurfaceFocusRole[] = Object.freeze([
  Object.freeze({ token: 'focus.default', width_px: 2, offset_px: 2, style: 'solid' }),
  Object.freeze({ token: 'focus.inset', width_px: 2, offset_px: 0, style: 'solid' }),
  Object.freeze({ token: 'focus.high-contrast', width_px: 3, offset_px: 2, style: 'double' }),
]) as readonly FoundationSurfaceFocusRole[];

const layer = (token: string, index: number, traps: boolean): FoundationSurfaceLayerRole =>
  Object.freeze({ token, index, traps_focus: traps }) as FoundationSurfaceLayerRole;

/**
 * The stacking order.
 *
 * Toast sits below drawer and modal, which is the one placement people argue about. The reason
 * is the invariant this list is checked against: a focus trap must be above everything that does
 * not trap, or the keyboard reaches a surface the eye cannot see. A toast that appears while a
 * modal is open has nothing the person can act on anyway — the modal owns the interaction, and a
 * modal that needs to report a result reports it inside itself.
 */
export const LAYER_ROLES: readonly FoundationSurfaceLayerRole[] = Object.freeze([
  layer('zindex.base', 0, false),
  layer('zindex.raised', 100, false),
  layer('zindex.sticky', 200, false),
  layer('zindex.dropdown', 300, false),
  layer('zindex.popover', 400, false),
  layer('zindex.tooltip', 500, false),
  layer('zindex.toast', 600, false),
  layer('zindex.coachmark', 700, false),
  layer('zindex.drawer', 800, true),
  layer('zindex.modal', 900, true),
]);

const series = (
  index: number,
  ramp: string,
  dash: FoundationSurfaceDatavizSeries['dash_pattern'],
  marker: FoundationSurfaceDatavizSeries['marker'],
): FoundationSurfaceDatavizSeries =>
  Object.freeze({
    index,
    color: `ramp.${ramp}.600`,
    dash_pattern: dash,
    marker,
  }) as FoundationSurfaceDatavizSeries;

/** Eight categorical slots, each separated twice: once by hue, once by dash-and-marker. */
export const DATAVIZ_SERIES: readonly FoundationSurfaceDatavizSeries[] = Object.freeze([
  series(0, 'viz7', 'solid', 'circle'),
  series(1, 'viz2', 'dashed', 'square'),
  series(2, 'viz3', 'dotted', 'triangle'),
  series(3, 'viz4', 'dash-dot', 'diamond'),
  series(4, 'viz5', 'long-dash', 'cross'),
  series(5, 'viz6', 'solid', 'plus'),
  series(6, 'viz', 'dashed', 'triangle'),
  series(7, 'viz8', 'dotted', 'diamond'),
]);

const status = (
  name: FoundationSurfaceStatusRole['status'],
  intent: FoundationSurfaceStatusRole['intent'],
): FoundationSurfaceStatusRole =>
  Object.freeze({
    status: name,
    intent,
    label_key: `foundation.status.${name.replace(/-/g, '_')}`,
  }) as FoundationSurfaceStatusRole;

export const STATUS_ROLES: readonly FoundationSurfaceStatusRole[] = Object.freeze([
  status('healthy', 'success'),
  status('warning', 'warning'),
  status('critical', 'danger'),
  status('informative', 'informative'),
  status('neutral', 'neutral'),
  status('disabled', 'neutral'),
  status('pending', 'warning'),
  status('approved', 'success'),
  status('rejected', 'danger'),
  status('overdue', 'danger'),
  status('draft', 'neutral'),
  status('paused', 'warning'),
  status('running', 'informative'),
  status('queued', 'neutral'),
  status('scheduled', 'neutral'),
  status('cancelled', 'neutral'),
  status('succeeded', 'success'),
  status('failed', 'danger'),
]);

/** The platform token set, assembled once. */
export function buildTokenSet(
  seeds: readonly RampSeed[] = PLATFORM_SEEDS,
): FoundationSurfaceTokenSet {
  return Object.freeze({
    ramps: Object.freeze(seeds.map(rampFromSeed)),
    colors: COLOR_ROLES,
    type: TYPE_ROLES,
    space: SPACE_ROLES,
    radius: RADIUS_ROLES,
    elevation: ELEVATION_ROLES,
    motion: MOTION_ROLES,
    focus: FOCUS_ROLES,
    layers: LAYER_ROLES,
    dataviz: DATAVIZ_SERIES,
    status: STATUS_ROLES,
  }) as FoundationSurfaceTokenSet;
}

export const PLATFORM_TOKENS: FoundationSurfaceTokenSet = buildTokenSet();
