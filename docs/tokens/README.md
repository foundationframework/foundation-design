# Foundation design tokens

`@ottili/foundation-design/tokens` is the token graph every UI-kit job builds on. It is a set of
**semantic roles** — colour, type, spacing, radius, elevation, motion, focus, z-layers, data
visualisation and status — resolved from a small set of **ramp seeds** by one function
(`rampFromSeed`). A tenant re-seeds `brand` and `accent` and gets a full palette back; the
platform's own ramps are the same object, so a tenant palette and the platform palette can never
drift.

## Subpaths

| Subpath | Exports | Concern |
|---|---|---|
| `.` | `PLATFORM_TOKENS`, `PLATFORM_SEEDS`, `buildTokenSet` | The assembled token set and the seed list |
| `./tokens` | Re-exports the above | Convenience barrel |
| `./tokens/index` | Re-exports `./tokens` plus layout and forced-colours | The full token barrel |
| `./tokens/layout` | `BREAKPOINTS`, `CONTAINERS`, `CONTAINER_QUERY_SIZES`, `queryForBreakpoint`, `containerAt` | Breakpoints, container widths, container queries |
| `./tokens/forced-colours` | `SYSTEM_COLORS`, `FORCED_COLOURS_TOKEN_OVERRIDES`, `forcedColoursOverride`, `isForcedColours` | Windows High Contrast / forced-colours substitution |
| `./themes` | `THEMES`, `resolveTheme`, `resolveSeeded`, `auditContrast`, `cssVariables`, `cssVariableName` | Theme resolution, contrast audit, CSS custom-property emission |
| `./theme-packs` | `THEME_PACKS`, `auditThemePack`, `themePacksByCategory` | Curated brand starting points |
| `./customization` | `validateDraft`, `publish`, `rollback`, `VALIDATION_APPEARANCES` | Tenant draft lifecycle |

## How a theme resolves

`resolveTheme(tokens, themeId, appearance)` walks the token graph once per appearance and
produces flat maps: `colors`, `dimensions`, `typography`, `motion`, `elevation`, `layers`,
`focus`, `series`, `sequential`, `status`. Nothing per component resolves its own tokens — a
component that did would resolve under whatever appearance was current when it rendered, which is
how half a page ends up in the previous density after a preference change.

The precedence inside `colors` is:

1. **Forced colours** — the OS has painted in high contrast; the token is replaced with a system
   colour and the ramp is not consulted at all.
2. **High contrast** — the `HIGH_CONTRAST` map moves the token onto a different ramp step.
3. **Light / dark** — the role's `light` or `dark` ramp reference.

## Contrast floor

Every text and border role names the surface it must be legible on and the ratio it owes
(`min_contrast`). `auditContrast` measures a *resolved* theme, not the token graph, which is the
only measurement that says anything about a re-seeded tenant palette: the tenant never touched
the graph. The contract enforces 4.5:1 for text and 3:1 for UI; `validateDraft` runs the audit in
all four appearances (light/dark x standard/high) and refuses a draft that fails any of them.

## Density

Density is not a font-size multiplier. `space.row` shrinks by a third from spacious to compact
while `space.gutter` barely moves, because a compact table wants tighter rows and the same page
margins — scaling everything by one factor produces a compact mode that looks like a zoomed-out
screenshot. Every spacing and radius role carries three values, one per density.

## Motion

Every motion role carries a `reduced_motion` policy:

- `keep` — zero duration is not motion; the token exists so a caller can name "no transition".
- `shorten` — clamped to 60 ms, for a colour cross-fade with no positional change.
- `disable` — set to 0, for anything that travels.

## Stacking

`zindex.modal` (900) and `zindex.drawer` (800) trap focus; everything else does not. The
invariant this list is checked against: a focus trap must be above everything that does not trap,
or the keyboard reaches a surface the eye cannot see.

## Tests

- `packages/foundation-design/tests/tokens/layout.test.mjs`
- `packages/foundation-design/tests/tokens/brand-override.test.mjs`
- `tests/foundation/tokens/forced-colours.test.mjs`
