// @ottili/foundation-design — subpath "./tokens/index"
//
// The token barrel.
//
// This is the exports-map convention every later UI-kit job follows: a subpath per concern,
// re-exported from one barrel, so a consumer imports `@ottili/foundation-design/tokens` for the
// whole graph and `@ottili/foundation-design/tokens/layout` for one piece. The barrel never
// re-exports a *renderer* — that is the boundary this package holds, and a barrel that reached
// for one would quietly import a DOM dependency into a package that declares browser support.

export {
  PLATFORM_TOKENS,
  PLATFORM_SEEDS,
  RAMP_STEPS,
  COLOR_ROLES,
  TYPE_ROLES,
  SPACE_ROLES,
  RADIUS_ROLES,
  ELEVATION_ROLES,
  MOTION_ROLES,
  FOCUS_ROLES,
  LAYER_ROLES,
  DATAVIZ_SERIES,
  STATUS_ROLES,
  buildTokenSet,
  rampFromSeed,
  hexToOklab,
  oklabToHex,
  type RampSeed,
  type Oklab,
} from '../tokens.js';

export {
  BREAKPOINTS,
  CONTAINERS,
  CONTAINER_QUERY_SIZES,
  LAYOUT_MIN_WIDTH_PX,
  LAYOUT_SINGLE_COLUMN_MAX_PX,
  queryForBreakpoint,
  containerAt,
  type Breakpoint,
  type ContainerWidth,
} from './layout.js';

export {
  SYSTEM_COLORS,
  FORCED_COLOURS_TOKEN_OVERRIDES,
  forcedColoursOverride,
  isForcedColours,
  type SystemColor,
  type ForcedColoursOverride,
} from './forced-colours.js';
