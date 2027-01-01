// @ottili/foundation-design — subpath "./theme-profile"
//
// The theme profile: the one value a product's look is stored as, moved over the wire, layered and
// applied.
//
// `theme-sets.ts` defines what can be chosen (a set and ten knobs). This module defines the thing
// that is chosen: a profile is `{ set, mode, knobs }`, written down in a stable, versioned
// document. Nothing here touches a DOM or a network, so the Console that edits a profile, the
// gateway that stores it and every product that applies it run the same code.
//
// **Layers.** A company has a default look, and each product may carry its own. The settings
// service resolves the most specific scope and stops there (it never merges), so a profile is
// always complete and an override replaces the layer below it whole. A layer that sets nothing
// reads as `inherit`. Because the settings service has no delete, "give this product the company
// look again" is stored as the empty string, and `readThemeProfile('')` is `inherit`.
//
// **What a person keeps.** The profile carries a *default* colour mode. A person's own preference
// (their system setting, or what they chose in Foundation preferences) wins over it, because
// colour mode is an accessibility need before it is a brand choice. Contrast is the same: the
// profile never lowers it.

import { DEFAULT_APPEARANCE, type Appearance, type ThemeMode } from './themes.js';
import {
  DEFAULT_THEME_KNOBS,
  THEME_KNOBS,
  accentProperties,
  appearanceForSet,
  auditThemeSet,
  draftThemeKnobs,
  normalizeThemeKnobs,
  themeKnobAttributes,
  themeSet,
  type ThemeKnobs,
  type ThemeSetAudit,
} from './theme-sets.js';

export const MODULE_ID = 'ottili.foundation.design/theme-profile' as const;

/** The wire tag of a stored profile. A document with any other tag is not read. */
export const THEME_PROFILE_SCHEMA = 'ottili.foundation.theme-profile/v1' as const;

/**
 * Where a profile lives in the Platform's typed settings.
 *
 * One key, two writable scopes: `company` is the look of every product of the company, `product`
 * is one product's own look. The key is declared by the Platform operator (or by the Console on
 * first use, when the deployment lists the owner); it is never a free-form blob.
 */
export const THEME_PROFILE_SETTING = Object.freeze({
  key: 'foundation.theme.profile',
  owner: 'platform.foundation',
  title_key: 'foundation.theme.profile.title',
  value_type: 'json',
  writable_scopes: Object.freeze(['product', 'company'] as const),
  data_class: 'configuration',
  /** The stored value of a layer that sets nothing. */
  inherit_value: '',
  /** A profile is a few hundred bytes; the bound keeps the key from becoming a file store. */
  max_length: 4096,
});

/** `system` follows the person's operating system; the other two are the brand's default. */
export type ThemeColourMode = 'system' | 'light' | 'dark';
export const THEME_COLOUR_MODES: readonly ThemeColourMode[] = Object.freeze([
  'system',
  'light',
  'dark',
]);

export interface ThemeProfile {
  readonly schema: typeof THEME_PROFILE_SCHEMA;
  /** A theme set id (`THEME_SETS`). */
  readonly set: string;
  readonly mode: ThemeColourMode;
  /** Every knob, explicitly. A stored profile does not depend on a set's defaults staying put. */
  readonly knobs: ThemeKnobs;
}

/**
 * The look a product has when nobody configured anything: the standard set, light, every knob at
 * its default. A product that brings its own brand tokens keeps them — this profile adds no
 * accent, so it overrides nothing.
 */
export const DEFAULT_THEME_PROFILE: ThemeProfile = Object.freeze({
  schema: THEME_PROFILE_SCHEMA,
  set: 'ottili-standard',
  mode: 'light',
  knobs: DEFAULT_THEME_KNOBS,
});

export type ThemeProfileFindingCode =
  | 'not_json'
  | 'not_an_object'
  | 'wrong_schema'
  | 'unknown_set'
  | 'invalid_mode'
  | 'unknown_knob'
  | 'invalid_value';

export interface ThemeProfileFinding {
  readonly code: ThemeProfileFindingCode;
  /** The field the finding is about; `''` for the document as a whole. */
  readonly field: string;
}

export interface ThemeProfileReading {
  /**
   * `inherit`: this layer sets nothing (or holds something unreadable) and the layer below it
   * applies. `profile`: this layer's own, complete profile.
   */
  readonly kind: 'inherit' | 'profile';
  /** The profile to use when `kind` is `profile`; the default profile when it is `inherit`. */
  readonly profile: ThemeProfile;
  readonly findings: readonly ThemeProfileFinding[];
}

const INHERIT = (findings: readonly ThemeProfileFinding[] = []): ThemeProfileReading =>
  Object.freeze({
    kind: 'inherit',
    profile: DEFAULT_THEME_PROFILE,
    findings: Object.freeze([...findings]),
  });

/**
 * Read a stored value.
 *
 * The input is untrusted — it came out of a database any admin could write to, or off the wire —
 * so nothing here throws and nothing unknown is applied. A value that cannot be read is
 * `inherit` with the reason in `findings`: a broken override must never break the product that
 * reads it, and the layer below is always a sane thing to show. A readable document with a bad
 * *part* (an unknown knob, an invalid colour) keeps the good parts and reports the rest.
 */
export function readThemeProfile(value: unknown): ThemeProfileReading {
  if (value === null || value === undefined) return INHERIT();
  let document: unknown = value;
  if (typeof value === 'string') {
    if (value.trim() === '') return INHERIT();
    try {
      document = JSON.parse(value) as unknown;
    } catch {
      return INHERIT([{ code: 'not_json', field: '' }]);
    }
  }
  if (document === null || typeof document !== 'object' || Array.isArray(document)) {
    return INHERIT([{ code: 'not_an_object', field: '' }]);
  }
  const input = document as Record<string, unknown>;
  if (input['schema'] !== THEME_PROFILE_SCHEMA) {
    return INHERIT([{ code: 'wrong_schema', field: 'schema' }]);
  }

  const findings: ThemeProfileFinding[] = [];

  let set = DEFAULT_THEME_PROFILE.set;
  if (typeof input['set'] === 'string' && themeSet(input['set']) !== undefined) {
    set = input['set'];
  } else {
    findings.push({ code: 'unknown_set', field: 'set' });
  }

  let mode: ThemeColourMode = DEFAULT_THEME_PROFILE.mode;
  if (THEME_COLOUR_MODES.includes(input['mode'] as ThemeColourMode)) {
    mode = input['mode'] as ThemeColourMode;
  } else {
    findings.push({ code: 'invalid_mode', field: 'mode' });
  }

  const knobs = normalizeThemeKnobs(input['knobs'], set);
  for (const finding of knobs.findings) {
    findings.push({
      code: finding.code === 'unknown_knob' ? 'unknown_knob' : 'invalid_value',
      field: `knobs.${finding.knob}`,
    });
  }

  return Object.freeze({
    kind: 'profile',
    profile: Object.freeze({ schema: THEME_PROFILE_SCHEMA, set, mode, knobs: knobs.knobs }),
    findings: Object.freeze(findings),
  });
}

/**
 * The stored form of a profile.
 *
 * Key order is fixed by construction (`THEME_KNOBS` is a frozen array), so two equal profiles
 * serialise to the same bytes and a revision comparison means what it says. Knobs are spelled in
 * snake_case, as the customization draft contract spells them; `readThemeProfile` accepts both.
 */
export function serializeThemeProfile(profile: ThemeProfile): string {
  return JSON.stringify({
    schema: THEME_PROFILE_SCHEMA,
    set: profile.set,
    mode: profile.mode,
    knobs: draftThemeKnobs(profile.knobs),
  });
}

/** The value a layer stores to say "use the layer below". */
export const INHERIT_VALUE: string = THEME_PROFILE_SETTING.inherit_value;

/** Two profiles that would look the same. */
export function themeProfilesEqual(a: ThemeProfile, b: ThemeProfile): boolean {
  return serializeThemeProfile(a) === serializeThemeProfile(b);
}

/**
 * Pick the profile to apply from layers ordered most specific first (a product's own, then the
 * company's). The first layer that is not `inherit` wins whole; no layer at all is the default
 * profile. `source` is the index of the winning layer, or -1 for the default.
 */
export function resolveThemeLayers(layers: readonly ThemeProfileReading[]): {
  readonly profile: ThemeProfile;
  readonly source: number;
} {
  for (let index = 0; index < layers.length; index += 1) {
    const layer = layers[index]!;
    if (layer.kind === 'profile') return Object.freeze({ profile: layer.profile, source: index });
  }
  return Object.freeze({ profile: DEFAULT_THEME_PROFILE, source: -1 });
}

/* ------------------------------------------------------------------------------ application */

export interface ThemeProfileContext {
  /** What the person's system prefers. Used when the profile's mode is `system`. */
  readonly systemMode?: ThemeMode;
  /** The person's own saved preferences. These beat the profile's defaults. */
  readonly person?: Partial<
    Pick<Appearance, 'mode' | 'contrast' | 'uiScale' | 'reducedMotion' | 'direction'>
  >;
  /** The product's base theme id (the `data-ottili-theme` value). Defaults to `ottili`. */
  readonly themeId?: string;
}

export interface ResolvedThemeProfile {
  readonly set: string;
  readonly knobs: ThemeKnobs;
  /** The appearance the document is actually shown in, after the set's pins and the person's. */
  readonly appearance: Appearance;
  /** Attributes for `<html>` (or a scoped preview element). */
  readonly attributes: Readonly<Record<string, string>>;
  /** Custom properties for the accent, to be written through the CSSOM. Empty without an accent. */
  readonly properties: Readonly<Record<string, string>>;
}

/**
 * Everything a renderer needs to show a profile: the attributes, the accent properties and the
 * effective appearance. Pure, so it also runs on the server (the Console writes the attributes
 * into the document it serves, so the first paint already has the look).
 */
export function resolveThemeProfile(
  profile: ThemeProfile,
  context: ThemeProfileContext = {},
): ResolvedThemeProfile {
  const person = context.person ?? {};
  const mode: ThemeMode =
    person.mode ?? (profile.mode === 'system' ? (context.systemMode ?? 'light') : profile.mode);
  const base: Appearance = {
    ...DEFAULT_APPEARANCE,
    ...person,
    mode,
  };
  const appearance = appearanceForSet(profile.set, base, profile.knobs);
  const attributes: Record<string, string> = {
    'data-ottili-theme': context.themeId ?? 'ottili',
    ...themeKnobAttributes(profile.set, profile.knobs),
    'data-ottili-mode': appearance.mode,
    'data-ottili-contrast': appearance.contrast,
    'data-ottili-density': appearance.density,
    'data-ottili-motion': appearance.reducedMotion ? 'reduced' : 'full',
    dir: appearance.direction,
  };
  return Object.freeze({
    set: profile.set,
    knobs: profile.knobs,
    appearance,
    attributes: Object.freeze(attributes),
    properties: accentProperties(profile.set, profile.knobs.accent, appearance),
  });
}

/* ---------------------------------------------------------------------------------- audit */

/**
 * The contrast failures of a profile, in every appearance the set can be shown in.
 *
 * A set that pins a mode or a contrast is only measured there: Ottili Dark is never shown light,
 * High Contrast is never shown standard. An empty array is a profile the accessibility floor
 * admits; anything else must not be published.
 */
export function auditThemeProfile(profile: ThemeProfile): readonly ThemeSetAudit[] {
  const chosen = themeSet(profile.set);
  return Object.freeze(
    auditThemeSet(profile.set, profile.knobs.accent, {
      ...DEFAULT_APPEARANCE,
      density: profile.knobs.density,
    }).filter(
      (audit) =>
        audit.failures.length > 0 &&
        (chosen?.mode == null || chosen.mode === audit.appearance.mode) &&
        (chosen?.contrast == null || chosen.contrast === audit.appearance.contrast),
    ),
  );
}

/** How many contrast pairs fall below the floor. Zero means the profile may be published. */
export function themeProfileFailureCount(profile: ThemeProfile): number {
  return auditThemeProfile(profile).reduce((sum, audit) => sum + audit.failures.length, 0);
}

/** The knob ids a profile carries, for a form that renders from the schema. */
export const THEME_PROFILE_KNOB_IDS: readonly string[] = Object.freeze(
  THEME_KNOBS.map((descriptor) => descriptor.id as string),
);
