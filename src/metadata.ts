// @ottili/foundation-design — subpath "./metadata"
//
// The machine-readable export: what a coding agent reads instead of a screenshot.
//
// Prompt item 11 asks that someone can "assemble the right components, states and actions
// without screenshot coordinates". The three indexes below are what makes that possible: from a
// pattern to its components, from a state to the components that render it, and from an action
// to the components that emit it. Each is derived from the catalogue, so a component added
// without a state or without a home in any pattern shows up as a hole rather than as nothing.

import type { FoundationSurfaceSurfaceCatalogue } from '@ottili/foundation-contracts/design';
import { COMPONENTS, PATTERNS } from './components.js';
import { CATALOGUE_LOCALES, SUPPORTED_LOCALES } from './messages.js';
import { THEMES } from './themes.js';

export const MODULE_ID = 'ottili.foundation.design/metadata' as const;

export interface DesignMetadata {
  readonly schema_version: 'ottili.foundation.design-metadata/v1';
  readonly owner: string;
  readonly revision: string;
  readonly package_version: string;
  readonly themes: readonly string[];
  /** Runtime locale tags the design package can format and negotiate. */
  readonly locales: readonly string[];
  /** Locale tags with complete, reviewed Foundation Design message catalogues. */
  readonly catalogue_locales: readonly string[];
  readonly components: readonly {
    readonly id: string;
    readonly family: string;
    readonly renderers: readonly string[];
    readonly states: readonly string[];
    readonly role: string;
    readonly name_source: string;
    readonly interactive: boolean;
    readonly focus_management: string;
    readonly keyboard: readonly {
      readonly chord: string;
      readonly action: string;
      readonly when: string;
    }[];
    readonly slots: readonly {
      readonly name: string;
      readonly required: boolean;
      readonly accepts?: string | null;
    }[];
    readonly actions: readonly string[];
    readonly evidence_images: readonly string[];
  }[];
  readonly patterns: readonly {
    readonly id: string;
    readonly components: readonly string[];
    readonly states: readonly string[];
    readonly evidence_images: readonly string[];
  }[];
  readonly index: {
    readonly by_state: Readonly<Record<string, readonly string[]>>;
    readonly by_action: Readonly<Record<string, readonly string[]>>;
    readonly by_family: Readonly<Record<string, readonly string[]>>;
    readonly orphan_components: readonly string[];
  };
}

/**
 * Components that no pattern uses.
 *
 * Reported rather than hidden. A component with no pattern is either a gap in the pattern list
 * or a component nobody has a use for, and both are worth seeing — the design skill's guidance
 * is only as good as its coverage, and an orphan is exactly where a caller will improvise.
 */
function orphanComponents(): readonly string[] {
  const used = new Set(PATTERNS.flatMap((p) => p.components));
  return Object.freeze(
    COMPONENTS.filter((c) => !used.has(c.component_id)).map((c) => c.component_id),
  );
}

export function designMetadata(catalogue: FoundationSurfaceSurfaceCatalogue): DesignMetadata {
  const byState: Record<string, string[]> = {};
  const byAction: Record<string, string[]> = {};
  const byFamily: Record<string, string[]> = {};
  for (const component of COMPONENTS) {
    for (const state of component.states) (byState[state] ??= []).push(component.component_id);
    for (const action of component.actions ?? [])
      (byAction[action] ??= []).push(component.component_id);
    (byFamily[component.family] ??= []).push(component.component_id);
  }
  const freezeIndex = (
    source: Record<string, string[]>,
  ): Readonly<Record<string, readonly string[]>> =>
    Object.freeze(
      Object.fromEntries(
        Object.entries(source)
          .sort(([a], [b]) => (a < b ? -1 : 1))
          .map(([k, v]) => [k, Object.freeze([...v].sort())]),
      ),
    );

  return Object.freeze({
    schema_version: 'ottili.foundation.design-metadata/v1' as const,
    owner: catalogue.owner,
    revision: catalogue.revision,
    package_version: '3.0.0-alpha.1',
    themes: Object.freeze(THEMES.map((t) => t.theme_id)),
    locales: SUPPORTED_LOCALES,
    catalogue_locales: CATALOGUE_LOCALES,
    components: Object.freeze(
      COMPONENTS.map((c) =>
        Object.freeze({
          id: c.component_id,
          family: c.family,
          renderers: c.renderers,
          states: c.states,
          role: c.accessibility.role,
          name_source: c.accessibility.name_source,
          interactive: c.accessibility.interactive,
          focus_management: c.accessibility.focus_management ?? 'none',
          keyboard: c.accessibility.keyboard,
          slots: Object.freeze(
            c.slots.map((slot) =>
              Object.freeze({
                name: slot.name,
                required: slot.required,
                accepts: slot.accepts ?? null,
              }),
            ),
          ),
          actions: c.actions ?? Object.freeze([]),
          evidence_images: c.evidence_images ?? Object.freeze([]),
        }),
      ),
    ),
    patterns: Object.freeze(
      PATTERNS.map((p) =>
        Object.freeze({
          id: p.pattern_id,
          components: p.components,
          states: p.states,
          evidence_images: p.evidence_images,
        }),
      ),
    ),
    index: Object.freeze({
      by_state: freezeIndex(byState),
      by_action: freezeIndex(byAction),
      by_family: freezeIndex(byFamily),
      orphan_components: orphanComponents(),
    }),
  });
}
