// @ottili/foundation-design — subpath "./tokens"
//
// The machine-readable twin of packages/foundation-design/docs/tokens/CONTRACT.md.
//
// Every entry here must have a corresponding test in
// packages/foundation-design/tests/tokens/. Where this file and the document disagree, the
// TypeScript types win for compilation and the document wins for human review; drift between
// them is a defect in this job.

export const CONTRACT_MODULE_ID = 'ottili.foundation.design/tokens/contracts' as const;
export const CONTRACT_VERSION = '1.0.0' as const;

/** A keyboard-map entry. Tokens have no keyboard map; this shape is here so the contract
 *  document can reuse the same vocabulary as the component contracts. */
export interface KeyboardMapEntry {
  readonly key: string;
  readonly action: string;
  readonly when?: string;
}

/** A component/UI state. */
export interface ComponentState {
  readonly name: string;
  readonly roles: readonly string[];
  readonly aria: readonly string[];
}

/** The design tokens a surface consumes or produces, grouped by category. */
export interface TokenConsumption {
  readonly category:
    | 'colour'
    | 'spacing'
    | 'typography'
    | 'radius'
    | 'elevation'
    | 'motion'
    | 'density'
    | 'focus'
    | 'layer'
    | 'dataviz'
    | 'status';
  readonly tokens: readonly string[];
}

/** Accessibility contract for a surface. */
export interface AccessibilityContract {
  readonly roles: readonly string[];
  readonly keyboardMap: readonly KeyboardMapEntry[];
  readonly focusOrder: string;
  readonly focusRestoration: string;
  readonly liveRegions: readonly string[];
  readonly minTargetPx: number;
  readonly forcedColours: 'supported' | 'unsupported';
  readonly reducedMotion: 'respects' | 'ignores';
  readonly logicalCss: boolean;
}

/** Internationalisation contract. */
export interface I18nContract {
  readonly keys: readonly string[];
  readonly localeFormatting: 'Intl';
  readonly rtlSafe: boolean;
}

/** Versioning contract. */
export interface VersioningContract {
  readonly public: readonly string[];
  readonly internal: readonly string[];
  readonly breakingChannel: string;
}

/** The full contract for one public surface. */
export interface TokenSurfaceContract {
  readonly name: string;
  readonly version: string;
  readonly summary: string;
  readonly props: readonly TokenPropContract[];
  readonly controlled: boolean;
  readonly uncontrolled: boolean;
  readonly events: readonly TokenEventContract[];
  readonly slots: readonly string[];
  readonly refs: readonly string[];
  readonly polymorphism: string;
  readonly states: readonly ComponentState[];
  readonly tokens: readonly TokenConsumption[];
  readonly a11y: AccessibilityContract;
  readonly i18n: I18nContract;
  readonly versioning: VersioningContract;
}

export interface TokenPropContract {
  readonly name: string;
  readonly type: string;
  readonly required: boolean;
  readonly default: string;
  readonly description: string;
}

export interface TokenEventContract {
  readonly name: string;
  readonly payload: string;
  readonly description: string;
}

/* ---------------------------------------------------------------------------------- surfaces */

const COLOUR_TOKENS = [
  'color.surface.canvas', 'color.surface.raised', 'color.surface.sunken',
  'color.surface.overlay', 'color.surface.inverse', 'color.surface.selected',
  'color.surface.hover', 'color.text.primary', 'color.text.secondary',
  'color.text.muted', 'color.text.inverse', 'color.text.brand',
  'color.text.danger', 'color.text.success', 'color.text.warning',
  'color.text.informative', 'color.border.default', 'color.border.subtle',
  'color.border.strong', 'color.border.brand', 'color.border.danger',
  'color.fill.brand', 'color.fill.brand-hover', 'color.fill.neutral',
  'color.fill.success', 'color.fill.success-subtle', 'color.fill.warning',
  'color.fill.warning-subtle', 'color.fill.danger', 'color.fill.danger-subtle',
  'color.fill.informative', 'color.fill.informative-subtle', 'color.text.on-fill',
  'color.focus.ring', 'color.focus.ring-inverse', 'color.overlay.scrim',
] as const;

const SPACING_TOKENS = [
  'space.none', 'space.hair', 'space.tight', 'space.snug', 'space.base',
  'space.loose', 'space.section', 'space.page', 'space.gutter', 'space.row',
  'space.control-height', 'space.touch-target',
] as const;

const TYPE_TOKENS = [
  'type.display', 'type.h1', 'type.h2', 'type.h3', 'type.body-large',
  'type.body', 'type.small', 'type.caption', 'type.overline', 'type.mono',
] as const;

const RADIUS_TOKENS = [
  'radius.none', 'radius.sm', 'radius.md', 'radius.lg', 'radius.xl', 'radius.2xl',
] as const;

const ELEVATION_TOKENS = [
  'elevation.none', 'elevation.ambient', 'elevation.raised',
  'elevation.floating', 'elevation.overlay',
] as const;

const MOTION_TOKENS = [
  'motion.instant', 'motion.tint', 'motion.fast', 'motion.normal',
  'motion.slow', 'motion.enter', 'motion.exit', 'motion.spinner',
] as const;

const FOCUS_TOKENS = ['focus.default', 'focus.inset', 'focus.high-contrast'] as const;

const LAYER_TOKENS = [
  'zindex.base', 'zindex.raised', 'zindex.sticky', 'zindex.dropdown',
  'zindex.popover', 'zindex.tooltip', 'zindex.toast', 'zindex.coachmark',
  'zindex.drawer', 'zindex.modal',
] as const;

const DATAVIZ_TOKENS = [
  'dataviz.0.color', 'dataviz.0.dash_pattern', 'dataviz.0.marker',
  'dataviz.1.color', 'dataviz.1.dash_pattern', 'dataviz.1.marker',
  'dataviz.2.color', 'dataviz.2.dash_pattern', 'dataviz.2.marker',
  'dataviz.3.color', 'dataviz.3.dash_pattern', 'dataviz.3.marker',
  'dataviz.4.color', 'dataviz.4.dash_pattern', 'dataviz.4.marker',
  'dataviz.5.color', 'dataviz.5.dash_pattern', 'dataviz.5.marker',
  'dataviz.6.color', 'dataviz.6.dash_pattern', 'dataviz.6.marker',
  'dataviz.7.color', 'dataviz.7.dash_pattern', 'dataviz.7.marker',
] as const;

const STATUS_TOKENS = [
  'status.healthy', 'status.warning', 'status.critical', 'status.informative',
  'status.neutral', 'status.disabled', 'status.pending', 'status.approved',
  'status.rejected', 'status.overdue', 'status.draft', 'status.paused',
  'status.running', 'status.queued', 'status.scheduled', 'status.cancelled',
  'status.succeeded', 'status.failed',
] as const;

const DENSITY_TOKENS = [
  '--ottili-density-compact', '--ottili-density-comfortable', '--ottili-density-spacious',
] as const;

const NO_EVENTS = Object.freeze([]) as readonly TokenEventContract[];
const NO_STATES = Object.freeze([]) as readonly ComponentState[];
const NO_SLOTS = Object.freeze([]) as readonly string[];
const NO_REFS = Object.freeze([]) as readonly string[];

const PURE_A11Y = Object.freeze({
  roles: [] as readonly string[],
  keyboardMap: [] as readonly KeyboardMapEntry[],
  focusOrder: 'n/a',
  focusRestoration: 'n/a',
  liveRegions: [] as readonly string[],
  minTargetPx: 0,
  forcedColours: 'supported' as const,
  reducedMotion: 'respects' as const,
  logicalCss: true,
});

const PURE_I18N = Object.freeze({
  keys: [] as readonly string[],
  localeFormatting: 'Intl' as const,
  rtlSafe: true,
});

const INTERNAL = ['hexToOklab', 'oklabToHex', 'rampFromSeed', 'buildTokenSet'] as const;

export const TOKEN_CONTRACTS: readonly TokenSurfaceContract[] = Object.freeze([
  Object.freeze({
    name: 'PLATFORM_TOKENS',
    version: '1.0.0',
    summary:
      'The assembled platform token set: ramps, semantic colour/spacing/type/motion/density/elevation/layer roles, the data-viz palette and the status roles.',
    props: Object.freeze([
      Object.freeze({
        name: 'seeds',
        type: 'readonly RampSeed[]',
        required: false,
        default: 'PLATFORM_SEEDS',
        description: 'The ramps to build. Defaults to the platform seeds; a tenant supplies its own only through a draft.',
      }),
    ]),
    controlled: false,
    uncontrolled: true,
    events: NO_EVENTS,
    slots: NO_SLOTS,
    refs: NO_REFS,
    polymorphism: 'seeds — the token set is parameterised by its ramp seeds',
    states: NO_STATES,
    tokens: Object.freeze([
      Object.freeze({ category: 'colour', tokens: COLOUR_TOKENS }),
      Object.freeze({ category: 'spacing', tokens: SPACING_TOKENS }),
      Object.freeze({ category: 'typography', tokens: TYPE_TOKENS }),
      Object.freeze({ category: 'radius', tokens: RADIUS_TOKENS }),
      Object.freeze({ category: 'elevation', tokens: ELEVATION_TOKENS }),
      Object.freeze({ category: 'motion', tokens: MOTION_TOKENS }),
      Object.freeze({ category: 'focus', tokens: FOCUS_TOKENS }),
      Object.freeze({ category: 'layer', tokens: LAYER_TOKENS }),
      Object.freeze({ category: 'dataviz', tokens: DATAVIZ_TOKENS }),
      Object.freeze({ category: 'status', tokens: STATUS_TOKENS }),
    ]),
    a11y: PURE_A11Y,
    i18n: PURE_I18N,
    versioning: Object.freeze({
      public: ['PLATFORM_TOKENS', 'PLATFORM_SEEDS', 'buildTokenSet', 'rampFromSeed'],
      internal: INTERNAL,
      breakingChannel: 'foundation-design changeset',
    }),
  }) as TokenSurfaceContract,
  Object.freeze({
    name: 'PLATFORM_SEEDS',
    version: '1.0.0',
    summary:
      'The fifteen platform ramp seeds. Thirteen are locked; a tenant may re-seed only brand and accent.',
    props: Object.freeze([]),
    controlled: false,
    uncontrolled: true,
    events: NO_EVENTS,
    slots: NO_SLOTS,
    refs: NO_REFS,
    polymorphism: 'none — a frozen catalogue',
    states: NO_STATES,
    tokens: Object.freeze([
      Object.freeze({ category: 'colour', tokens: ['ramp.brand', 'ramp.accent', 'ramp.neutral', 'ramp.success', 'ramp.warning', 'ramp.danger', 'ramp.informative', 'ramp.viz', 'ramp.viz2', 'ramp.viz3', 'ramp.viz4', 'ramp.viz5', 'ramp.viz6', 'ramp.viz7', 'ramp.viz8'] }),
    ]),
    a11y: PURE_A11Y,
    i18n: PURE_I18N,
    versioning: Object.freeze({
      public: ['PLATFORM_SEEDS'],
      internal: [],
      breakingChannel: 'foundation-design changeset',
    }),
  }) as TokenSurfaceContract,
  Object.freeze({
    name: 'rampFromSeed',
    version: '1.0.0',
    summary:
      'Build a full thirteen-step ramp from one seed hex. The seed contributes hue and chroma; the ladder contributes lightness.',
    props: Object.freeze([
      Object.freeze({
        name: 'seed',
        type: 'RampSeed',
        required: true,
        default: 'n/a',
        description: 'The seed. Its hex must be a 3- or 6-digit #RRGGBB.',
      }),
    ]),
    controlled: false,
    uncontrolled: true,
    events: NO_EVENTS,
    slots: NO_SLOTS,
    refs: NO_REFS,
    polymorphism: 'none — pure function',
    states: NO_STATES,
    tokens: Object.freeze([
      Object.freeze({ category: 'colour', tokens: ['ramp.*'] }),
    ]),
    a11y: PURE_A11Y,
    i18n: PURE_I18N,
    versioning: Object.freeze({
      public: ['rampFromSeed'],
      internal: [],
      breakingChannel: 'foundation-design changeset',
    }),
  }) as TokenSurfaceContract,
  Object.freeze({
    name: 'hexToOklab',
    version: '1.0.0',
    summary: 'Convert a hex string to an Oklab triple. Throws on malformed input.',
    props: Object.freeze([
      Object.freeze({
        name: 'hex',
        type: 'string',
        required: true,
        default: 'n/a',
        description: 'A 3- or 6-digit #RRGGBB string, with or without the leading #.',
      }),
    ]),
    controlled: false,
    uncontrolled: true,
    events: NO_EVENTS,
    slots: NO_SLOTS,
    refs: NO_REFS,
    polymorphism: 'none — pure function',
    states: NO_STATES,
    tokens: Object.freeze([]),
    a11y: PURE_A11Y,
    i18n: PURE_I18N,
    versioning: Object.freeze({
      public: ['hexToOklab'],
      internal: ['oklabToHex'],
      breakingChannel: 'foundation-design changeset',
    }),
  }) as TokenSurfaceContract,
  Object.freeze({
    name: 'buildTokenSet',
    version: '1.0.0',
    summary:
      'Assemble a token set from seeds. Called once at import time to produce PLATFORM_TOKENS.',
    props: Object.freeze([
      Object.freeze({
        name: 'seeds',
        type: 'readonly RampSeed[]',
        required: false,
        default: 'PLATFORM_SEEDS',
        description: 'Ramps to include in the set.',
      }),
    ]),
    controlled: false,
    uncontrolled: true,
    events: NO_EVENTS,
    slots: NO_SLOTS,
    refs: NO_REFS,
    polymorphism: 'seeds',
    states: NO_STATES,
    tokens: Object.freeze([
      Object.freeze({ category: 'colour', tokens: COLOUR_TOKENS }),
      Object.freeze({ category: 'spacing', tokens: SPACING_TOKENS }),
      Object.freeze({ category: 'typography', tokens: TYPE_TOKENS }),
      Object.freeze({ category: 'radius', tokens: RADIUS_TOKENS }),
      Object.freeze({ category: 'elevation', tokens: ELEVATION_TOKENS }),
      Object.freeze({ category: 'motion', tokens: MOTION_TOKENS }),
      Object.freeze({ category: 'focus', tokens: FOCUS_TOKENS }),
      Object.freeze({ category: 'layer', tokens: LAYER_TOKENS }),
      Object.freeze({ category: 'dataviz', tokens: DATAVIZ_TOKENS }),
      Object.freeze({ category: 'status', tokens: STATUS_TOKENS }),
    ]),
    a11y: PURE_A11Y,
    i18n: PURE_I18N,
    versioning: Object.freeze({
      public: ['buildTokenSet'],
      internal: INTERNAL,
      breakingChannel: 'foundation-design changeset',
    }),
  }) as TokenSurfaceContract,
]);
