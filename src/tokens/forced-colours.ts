// @ottili/foundation-design — subpath "./tokens/forced-colours"
//
// The Windows High Contrast / forced-colours vocabulary.
//
// These names exist so a renderer can ask "is the person in forced colours?" and then hand the
// whole token graph to a substitute map, rather than special-casing each component. The four
// system colours are the ones the OS paints for you; everything else is derived, because a
// forced-colours theme that only recoloured four tokens would leave every component still
// reaching for the ramp it was built against.

export const MODULE_ID = 'ottili.foundation.design/tokens/forced-colours' as const;

/** The four colours the operating system paints when forced colours are active. */
export const SYSTEM_COLORS: Record<string, string> = Object.freeze({
  /** The window background. */
  window: '#ffffff',
  /** The window text. */
  windowText: '#000000',
  /** The active caption bar. */
  caption: '#000000',
  /** The active caption text. */
  captionText: '#ffffff',
  /** The button face. */
  buttonFace: '#ffffff',
  /** The button text. */
  buttonText: '#000000',
  /** The button border. */
  buttonBorder: '#000000',
  /** The highlighted text background. */
  highlight: '#000000',
  /** The highlighted text. */
  highlightText: '#ffffff',
});

export type SystemColor = keyof typeof SYSTEM_COLORS;

/** The substitution a forced-colours appearance hands the token graph. */
export interface ForcedColoursOverride {
  readonly enabled: boolean;
  readonly system: Readonly<Record<string, string>>;
  /** The token names that must be replaced rather than themed. */
  readonly tokenOverrides: Readonly<Record<string, string>>;
}

/**
 * The forced-colours token map.
 *
 * Every entry here names a token that would otherwise resolve to a ramp step. In forced colours
 * the ramp is not consulted at all — the OS has already decided what "primary" means, and the
 * ramp's job was to make brand and accent legible, which forced colours has replaced with a
// binary on/off the system controls.
 */
export const FORCED_COLOURS_TOKEN_OVERRIDES: Readonly<Record<string, string>> = Object.freeze({
  'color.surface.canvas': 'window',
  'color.surface.raised': 'buttonFace',
  'color.surface.sunken': 'window',
  'color.surface.inverse': 'windowText',
  'color.text.primary': 'windowText',
  'color.text.secondary': 'windowText',
  'color.text.muted': 'windowText',
  'color.text.inverse': 'window',
  'color.text.on-fill': 'windowText',
  'color.border.subtle': 'buttonBorder',
  'color.border.default': 'buttonBorder',
  'color.border.strong': 'buttonBorder',
  'color.focus.ring': 'highlight',
  'color.focus.ring-inverse': 'highlightText',
  'color.fill.brand': 'highlight',
  'color.fill.brand-hover': 'highlight',
  'color.fill.neutral': 'buttonFace',
});

/** Build the override set for an appearance. */
export function forcedColoursOverride(enabled: boolean): ForcedColoursOverride {
  return Object.freeze({
    enabled,
    system: Object.freeze({ ...SYSTEM_COLORS }),
    tokenOverrides: enabled
      ? Object.freeze({ ...FORCED_COLOURS_TOKEN_OVERRIDES })
      : Object.freeze({}),
  });
}

/** Whether the current appearance is a forced-colours appearance. */
export function isForcedColours(appearance: { readonly forcedColours?: boolean }): boolean {
  return appearance.forcedColours === true;
}
