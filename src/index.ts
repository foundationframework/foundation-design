// @ottili/foundation-design — subpath "."
//
// The renderer-independent half of workstream E: tokens, themes, component and pattern
// semantics, the headless grid, board and chart models, the message catalogue and the
// customization engine.
//
// Nothing in this package touches a DOM, a terminal or React. That is the package boundary the
// prompt asks for in item 5 — "shared semantics, actions and state contracts may be shared; DOM
// components are not squeezed into the terminal" — expressed as a dependency edge rather than as
// a convention: `foundation-ui` and `foundation-tui` both depend on this, and neither depends on
// the other, so a DOM idea can only reach the terminal by first becoming renderer-neutral here.

import type { FoundationSurfaceSurfaceCatalogue } from '@ottili/foundation-contracts/design';
import { COMPONENTS, PATTERNS } from './components.js';
import { THEMES } from './themes.js';
import { PLATFORM_TOKENS } from './tokens.js';

export const FOUNDATION_PACKAGE_ID = '@ottili/foundation-design' as const;
export const FOUNDATION_PACKAGE_VERSION = '3.0.0-alpha.1' as const;
export const FOUNDATION_RUNTIME_SUPPORT = ['B', 'N', 'S', 'T'] as const;
export const MODULE_ID = 'ottili.foundation.design/index' as const;

export const DESIGN_OWNER = 'platform.foundation' as const;

/**
 * The catalogue revision.
 *
 * Derived from the catalogue's own content rather than bumped by hand: a revision someone has to
 * remember to change is a revision that is wrong exactly when it matters, which is the release
 * where a token moved and nobody said so. Crockford base32 without I, L, O and U, so it can be
 * read aloud.
 */
const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

/**
 * FNV-1a with four offset bases, mixed into sixteen Crockford characters.
 *
 * Deliberately not `node:crypto`: this package declares browser support, and a Node builtin in
 * its import graph would make that declaration false on the first bundle. The revision is a
 * change detector, not a security digest — nothing authenticates against it, and the artefact
 * digests that *are* security-relevant are taken over RFC 8785 bytes by the release tooling.
 */
const FNV_BASES = [0x811c9dc5, 0x01000193, 0x9e3779b9, 0x85ebca6b] as const;

export function catalogueRevision(payload: unknown): string {
  const text = JSON.stringify(payload);
  const words = FNV_BASES.map((base) => {
    let hash = base >>> 0;
    for (let i = 0; i < text.length; i += 1) {
      hash ^= text.charCodeAt(i) & 0xff;
      hash = Math.imul(hash, 0x01000193) >>> 0;
      hash ^= (text.charCodeAt(i) >>> 8) & 0xff;
      hash = Math.imul(hash, 0x01000193) >>> 0;
    }
    return hash >>> 0;
  });
  let out = '';
  for (const word of words) {
    for (let shift = 0; shift < 4; shift += 1) {
      out += CROCKFORD[(word >>> (shift * 8)) & 0x1f];
    }
  }
  return out;
}

/** The full design catalogue: what the lab renders, the metadata exports and the gate checks. */
export function designCatalogue(): FoundationSurfaceSurfaceCatalogue {
  const body = {
    owner: DESIGN_OWNER,
    tokens: PLATFORM_TOKENS,
    components: COMPONENTS,
    patterns: PATTERNS,
  };
  return Object.freeze({
    owner: DESIGN_OWNER,
    revision: catalogueRevision(body),
    tokens: PLATFORM_TOKENS,
    themes: THEMES,
    components: COMPONENTS,
    patterns: PATTERNS,
    source_digest: null,
  }) as FoundationSurfaceSurfaceCatalogue;
}

export {
  COMPONENTS,
  PATTERNS,
  componentById,
  componentsForRenderer,
  patternById,
} from './components.js';
export { PLATFORM_SEEDS, PLATFORM_TOKENS, buildTokenSet, rampFromSeed } from './tokens.js';
export { KIT_PALETTE, KIT_ROLE_MAP } from './kit-palette.js';
export {
  THEMES,
  DEFAULT_APPEARANCE,
  OTTILI_PRODUCT_TOKENS,
  resolveTheme,
  resolveSeeded,
  cssVariables,
  cssVariableName,
  auditContrast,
} from './themes.js';
export type { Appearance, ContrastLevel, Density, ResolvedTheme, ThemeMode } from './themes.js';
export { presentState, resolveState, permitsAction, STATE_PRECEDENCE } from './states.js';
export type { StateAction, StatePresentation } from './states.js';
export { CATALOGUES, CATALOGUE_LOCALES, DE, EN, SUPPORTED_LOCALES, directionFor } from './messages.js';
export type { Locale, MessageKey } from './messages.js';
export {
  DEFAULT_THEME_KNOBS,
  THEME_KNOBS,
  THEME_SETS,
  accentProperties,
  appearanceForSet,
  auditThemeSet,
  draftThemeKnobs,
  normalizeThemeKnobs,
  themeKnobAttributes,
  themeSet,
} from './theme-sets.js';
export type {
  CanvasTint,
  FontChoice,
  RadiusScale,
  SidebarTone,
  SurfaceStyle,
  MotionStyle,
  ThemeImage,
  ThemeKnobDescriptor,
  ThemeKnobFinding,
  ThemeKnobKind,
  ThemeKnobs,
  ThemeSet,
  ThemeSetAudit,
} from './theme-sets.js';
export {
  DEFAULT_THEME_PROFILE,
  INHERIT_VALUE,
  THEME_COLOUR_MODES,
  THEME_PROFILE_KNOB_IDS,
  THEME_PROFILE_SCHEMA,
  THEME_PROFILE_SETTING,
  auditThemeProfile,
  readThemeProfile,
  resolveThemeLayers,
  resolveThemeProfile,
  serializeThemeProfile,
  themeProfileFailureCount,
  themeProfilesEqual,
} from './theme-profile.js';
export type {
  ResolvedThemeProfile,
  ThemeColourMode,
  ThemeProfile,
  ThemeProfileContext,
  ThemeProfileFinding,
  ThemeProfileFindingCode,
  ThemeProfileReading,
} from './theme-profile.js';
