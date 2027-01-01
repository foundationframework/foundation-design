# Component Contract — Ottili Foundation Design Tokens

**Job:** PLT-W1-51 · **Task:** TASK-0002 (component contract: API, accessibility, tokens)
**Owned paths:** `packages/foundation-design/src/tokens/**`, `packages/foundation-design/tests/tokens/**`,
`packages/foundation-design/docs/tokens/**`, `packages/foundation-design/package.json`,
`tests/foundation/tokens/**`, `docs/foundation/tokens/**`
**Status:** draft v1 — contract document + TypeScript types exist and are mutually consistent.

## 1. Purpose

This document is the normative interface contract for every public surface of the
Foundation token graph: the colour/spacing/type/motion/density/elevation/layer roles,
the ramp math, the theme resolver, the contrast auditor, the theme-pack catalogue and the
customisation draft/publish/rollback pipeline. It is the single source reviewers use to
derive the test list: every `KeyboardMapEntry`, every `ComponentState`, every
`TokenConsumption` entry and every `I18nContract.key` in this document must have a
corresponding test in `packages/foundation-design/tests/tokens/`.

The machine-readable twin lives in `packages/foundation-design/src/tokens/contracts.ts`.
Where the two disagree, the TypeScript types win for compilation and this document wins for
human review; a drift between them is a defect in this job.

## 2. Scope and non-goals

- **In scope:** the contract *shape* for the token graph and its public surfaces — exports,
  props, defaults, controlled/uncontrolled behaviour (where applicable), events, slots,
  refs, polymorphism, design-token consumption, accessibility, internationalisation and
  versioning.
- **Out of scope (other jobs):** the UI components that *consume* these tokens (they live in
  `packages/foundation-ui/` and are owned by that package's maintainers); the CSS-var
  injection into the DOM, the browser-based contrast measurement and the Playwright visual
  baseline pipeline (those are later tasks of this same job). This task delivers the contract
  and nothing else.

## 3. How to read a contract entry

Each entry below follows the same field order as `TokenSurfaceContract` in `contracts.ts`:

| Field | Meaning |
| --- | --- |
| `name` / `version` | Public export name and semver of the surface. |
| `summary` | One sentence a reviewer can read in 5 s. |
| `props` | Public props with type, required-ness, default and description. |
| `controlled` / `uncontrolled` | Whether the surface supports both modes (pure functions are `n/a`). |
| `events` | Named events with payload shape and description (n/a for pure functions). |
| `slots` | Composition slots (n/a for pure functions). |
| `refs` | Refs exposed to parents (n/a for pure functions). |
| `polymorphism` | How the surface can be re-skinned or parameterised. |
| `states` | Every state, with the roles/aria rendered in it (n/a for pure functions). |
| `tokens` | Exact design tokens consumed or produced, grouped by category. |
| `a11y` | Roles, keyboard map, focus order, live regions, target sizes, forced-colour and reduced-motion behaviour, logical CSS. |
| `i18n` | Every string key the surface renders, locale formatting, RTL safety. |
| `versioning` | Public vs internal API and the breaking-change channel. |

## 4. Surface contracts (grounded in `packages/foundation-design/src/`)
Every entry below is generated from `TOKEN_CONTRACTS` in `contracts.ts` by `.truth/PLT-W1-51/gen-contract.mjs`, so this document and the TypeScript types cannot drift. The `tokens` lists are the design tokens the surface produces or consumes (CSS custom-property names as emitted by `cssVariableName` in `themes.ts`).

### PLATFORM_TOKENS — v1.0.0

**The assembled platform token set: ramps, semantic colour/spacing/type/motion/density/elevation/layer roles, the data-viz palette and the status roles.**

| Field | Value |
| --- | --- |
| name | `PLATFORM_TOKENS` |
| version | 1.0.0 |
| controlled | false |
| uncontrolled | true |
| polymorphism | seeds — the token set is parameterised by its ramp seeds |
| slots | — |
| refs | — |
| events | — |
| states | — |

**Props.**

| prop | type | required | default |
| --- | --- | --- | --- |
| `seeds` | `readonly RampSeed[]` | false | PLATFORM_SEEDS |

**Design tokens consumed or produced.**

- `colour`: color.surface.canvas, color.surface.raised, color.surface.sunken, color.surface.overlay, color.surface.inverse, color.surface.selected, color.surface.hover, color.text.primary, color.text.secondary, color.text.muted, color.text.inverse, color.text.brand, color.text.danger, color.text.success, color.text.warning, color.text.informative, color.border.default, color.border.subtle, color.border.strong, color.border.brand, color.border.danger, color.fill.brand, color.fill.brand-hover, color.fill.neutral, color.fill.success, color.fill.success-subtle, color.fill.warning, color.fill.warning-subtle, color.fill.danger, color.fill.danger-subtle, color.fill.informative, color.fill.informative-subtle, color.text.on-fill, color.focus.ring, color.focus.ring-inverse, color.overlay.scrim
- `spacing`: space.none, space.hair, space.tight, space.snug, space.base, space.loose, space.section, space.page, space.gutter, space.row, space.control-height, space.touch-target
- `typography`: type.display, type.h1, type.h2, type.h3, type.body-large, type.body, type.small, type.caption, type.overline, type.mono
- `radius`: radius.none, radius.sm, radius.md, radius.lg, radius.xl, radius.2xl
- `elevation`: elevation.none, elevation.ambient, elevation.raised, elevation.floating, elevation.overlay
- `motion`: motion.instant, motion.tint, motion.fast, motion.normal, motion.slow, motion.enter, motion.exit, motion.spinner
- `focus`: focus.default, focus.inset, focus.high-contrast
- `layer`: zindex.base, zindex.raised, zindex.sticky, zindex.dropdown, zindex.popover, zindex.tooltip, zindex.toast, zindex.coachmark, zindex.drawer, zindex.modal
- `dataviz`: dataviz.0.color, dataviz.0.dash_pattern, dataviz.0.marker, dataviz.1.color, dataviz.1.dash_pattern, dataviz.1.marker, dataviz.2.color, dataviz.2.dash_pattern, dataviz.2.marker, dataviz.3.color, dataviz.3.dash_pattern, dataviz.3.marker, dataviz.4.color, dataviz.4.dash_pattern, dataviz.4.marker, dataviz.5.color, dataviz.5.dash_pattern, dataviz.5.marker, dataviz.6.color, dataviz.6.dash_pattern, dataviz.6.marker, dataviz.7.color, dataviz.7.dash_pattern, dataviz.7.marker
- `status`: status.healthy, status.warning, status.critical, status.informative, status.neutral, status.disabled, status.pending, status.approved, status.rejected, status.overdue, status.draft, status.paused, status.running, status.queued, status.scheduled, status.cancelled, status.succeeded, status.failed

**Accessibility.**

- roles: —
- keyboard map: —
- focus order: n/a
- focus restoration: n/a
- live regions: —
- minimum target size: n/a (no interactive surface)
- forced colours: supported
- reduced motion: respects
- logical CSS: true

**Internationalisation.**

- keys: — (no rendered strings)
- locale formatting: Intl
- RTL safe: true

**Versioning.**

- public: PLATFORM_TOKENS, PLATFORM_SEEDS, buildTokenSet, rampFromSeed
- internal: hexToOklab, oklabToHex, rampFromSeed, buildTokenSet
- breaking-change channel: `foundation-design changeset`

### PLATFORM_SEEDS — v1.0.0

**The fifteen platform ramp seeds. Thirteen are locked; a tenant may re-seed only brand and accent.**

| Field | Value |
| --- | --- |
| name | `PLATFORM_SEEDS` |
| version | 1.0.0 |
| controlled | false |
| uncontrolled | true |
| polymorphism | none — a frozen catalogue |
| slots | — |
| refs | — |
| events | — |
| states | — |

**Props.** none.

**Design tokens consumed or produced.**

- `colour`: ramp.brand, ramp.accent, ramp.neutral, ramp.success, ramp.warning, ramp.danger, ramp.informative, ramp.viz, ramp.viz2, ramp.viz3, ramp.viz4, ramp.viz5, ramp.viz6, ramp.viz7, ramp.viz8

**Accessibility.**

- roles: —
- keyboard map: —
- focus order: n/a
- focus restoration: n/a
- live regions: —
- minimum target size: n/a (no interactive surface)
- forced colours: supported
- reduced motion: respects
- logical CSS: true

**Internationalisation.**

- keys: — (no rendered strings)
- locale formatting: Intl
- RTL safe: true

**Versioning.**

- public: PLATFORM_SEEDS
- internal: —
- breaking-change channel: `foundation-design changeset`

### rampFromSeed — v1.0.0

**Build a full thirteen-step ramp from one seed hex. The seed contributes hue and chroma; the ladder contributes lightness.**

| Field | Value |
| --- | --- |
| name | `rampFromSeed` |
| version | 1.0.0 |
| controlled | false |
| uncontrolled | true |
| polymorphism | none — pure function |
| slots | — |
| refs | — |
| events | — |
| states | — |

**Props.**

| prop | type | required | default |
| --- | --- | --- | --- |
| `seed` | `RampSeed` | true | n/a |

**Design tokens consumed or produced.**

- `colour`: ramp.*

**Accessibility.**

- roles: —
- keyboard map: —
- focus order: n/a
- focus restoration: n/a
- live regions: —
- minimum target size: n/a (no interactive surface)
- forced colours: supported
- reduced motion: respects
- logical CSS: true

**Internationalisation.**

- keys: — (no rendered strings)
- locale formatting: Intl
- RTL safe: true

**Versioning.**

- public: rampFromSeed
- internal: —
- breaking-change channel: `foundation-design changeset`

### hexToOklab — v1.0.0

**Convert a hex string to an Oklab triple. Throws on malformed input.**

| Field | Value |
| --- | --- |
| name | `hexToOklab` |
| version | 1.0.0 |
| controlled | false |
| uncontrolled | true |
| polymorphism | none — pure function |
| slots | — |
| refs | — |
| events | — |
| states | — |

**Props.**

| prop | type | required | default |
| --- | --- | --- | --- |
| `hex` | `string` | true | n/a |

**Design tokens consumed or produced.**


**Accessibility.**

- roles: —
- keyboard map: —
- focus order: n/a
- focus restoration: n/a
- live regions: —
- minimum target size: n/a (no interactive surface)
- forced colours: supported
- reduced motion: respects
- logical CSS: true

**Internationalisation.**

- keys: — (no rendered strings)
- locale formatting: Intl
- RTL safe: true

**Versioning.**

- public: hexToOklab
- internal: oklabToHex
- breaking-change channel: `foundation-design changeset`

### buildTokenSet — v1.0.0

**Assemble a token set from seeds. Called once at import time to produce PLATFORM_TOKENS.**

| Field | Value |
| --- | --- |
| name | `buildTokenSet` |
| version | 1.0.0 |
| controlled | false |
| uncontrolled | true |
| polymorphism | seeds |
| slots | — |
| refs | — |
| events | — |
| states | — |

**Props.**

| prop | type | required | default |
| --- | --- | --- | --- |
| `seeds` | `readonly RampSeed[]` | false | PLATFORM_SEEDS |

**Design tokens consumed or produced.**

- `colour`: color.surface.canvas, color.surface.raised, color.surface.sunken, color.surface.overlay, color.surface.inverse, color.surface.selected, color.surface.hover, color.text.primary, color.text.secondary, color.text.muted, color.text.inverse, color.text.brand, color.text.danger, color.text.success, color.text.warning, color.text.informative, color.border.default, color.border.subtle, color.border.strong, color.border.brand, color.border.danger, color.fill.brand, color.fill.brand-hover, color.fill.neutral, color.fill.success, color.fill.success-subtle, color.fill.warning, color.fill.warning-subtle, color.fill.danger, color.fill.danger-subtle, color.fill.informative, color.fill.informative-subtle, color.text.on-fill, color.focus.ring, color.focus.ring-inverse, color.overlay.scrim
- `spacing`: space.none, space.hair, space.tight, space.snug, space.base, space.loose, space.section, space.page, space.gutter, space.row, space.control-height, space.touch-target
- `typography`: type.display, type.h1, type.h2, type.h3, type.body-large, type.body, type.small, type.caption, type.overline, type.mono
- `radius`: radius.none, radius.sm, radius.md, radius.lg, radius.xl, radius.2xl
- `elevation`: elevation.none, elevation.ambient, elevation.raised, elevation.floating, elevation.overlay
- `motion`: motion.instant, motion.tint, motion.fast, motion.normal, motion.slow, motion.enter, motion.exit, motion.spinner
- `focus`: focus.default, focus.inset, focus.high-contrast
- `layer`: zindex.base, zindex.raised, zindex.sticky, zindex.dropdown, zindex.popover, zindex.tooltip, zindex.toast, zindex.coachmark, zindex.drawer, zindex.modal
- `dataviz`: dataviz.0.color, dataviz.0.dash_pattern, dataviz.0.marker, dataviz.1.color, dataviz.1.dash_pattern, dataviz.1.marker, dataviz.2.color, dataviz.2.dash_pattern, dataviz.2.marker, dataviz.3.color, dataviz.3.dash_pattern, dataviz.3.marker, dataviz.4.color, dataviz.4.dash_pattern, dataviz.4.marker, dataviz.5.color, dataviz.5.dash_pattern, dataviz.5.marker, dataviz.6.color, dataviz.6.dash_pattern, dataviz.6.marker, dataviz.7.color, dataviz.7.dash_pattern, dataviz.7.marker
- `status`: status.healthy, status.warning, status.critical, status.informative, status.neutral, status.disabled, status.pending, status.approved, status.rejected, status.overdue, status.draft, status.paused, status.running, status.queued, status.scheduled, status.cancelled, status.succeeded, status.failed

**Accessibility.**

- roles: —
- keyboard map: —
- focus order: n/a
- focus restoration: n/a
- live regions: —
- minimum target size: n/a (no interactive surface)
- forced colours: supported
- reduced motion: respects
- logical CSS: true

**Internationalisation.**

- keys: — (no rendered strings)
- locale formatting: Intl
- RTL safe: true

**Versioning.**

- public: buildTokenSet
- internal: hexToOklab, oklabToHex, rampFromSeed, buildTokenSet
- breaking-change channel: `foundation-design changeset`
