// @ottili/foundation-design — subpath "./tokens/layout"
//
// Breakpoints, container widths and the query vocabulary the rest of the system resolves against.
//
// Every width here is a *max* width, and the ladder climbs rather than falls. A `min-width`
// ladder is the usual pattern and it is wrong for this system: a query that says "at least 320 px"
// is true on a 4K monitor, where a `max-width: 600px` query is the one that actually matches the
// narrow column a 4K page gives its sidebar. The ladder is read top-down by the renderer, so the
// first match is the widest applicable, and the narrowest entry is the floor every page honours.

export const MODULE_ID = 'ottili.foundation.design/tokens/layout' as const;

/** The narrowest screen this system will lay out for. 320 px is the WCAG 2.2 reflow floor. */
export const LAYOUT_MIN_WIDTH_PX = 320;

/** The widest single-column width before the layout introduces a sidebar. */
export const LAYOUT_SINGLE_COLUMN_MAX_PX = 600;

export interface Breakpoint {
  readonly name: string;
  /** Upper edge, inclusive. The first matching entry in this list wins. */
  readonly maxPx: number;
  /** The container this breakpoint hands a renderer. */
  readonly container: string;
}

/**
 * The breakpoint ladder.
 *
 * Two entries below `single-column` are not a mistake: a 320 px phone and a 480 px small tablet
 * are both single column, but they are not the same page — the 480 px page gets a wider gutter
 * and the 320 px page drops its touch targets to the floor. Keeping them separate is what lets
 * a "compact" density on a 320 px screen differ from a "compact" density on a 480 px one without
 * the density token having to know about screen size at all.
 */
export const BREAKPOINTS: readonly Breakpoint[] = Object.freeze([
  Object.freeze({ name: 'xs', maxPx: 379, container: 'narrow' }),
  Object.freeze({ name: 'sm', maxPx: 599, container: 'narrow' }),
  Object.freeze({ name: 'md', maxPx: 767, container: 'single' }),
  Object.freeze({ name: 'lg', maxPx: 1023, container: 'double' }),
  Object.freeze({ name: 'xl', maxPx: 1279, container: 'double' }),
  Object.freeze({ name: '2xl', maxPx: 1535, container: 'triple' }),
  Object.freeze({ name: '3xl', maxPx: Infinity, container: 'triple' }),
]);

export interface ContainerWidth {
  readonly name: string;
  readonly maxPx: number;
}

/** The content container each breakpoint hands a renderer. */
export const CONTAINERS: readonly ContainerWidth[] = Object.freeze([
  Object.freeze({ name: 'narrow', maxPx: 320 }),
  Object.freeze({ name: 'single', maxPx: 600 }),
  Object.freeze({ name: 'double', maxPx: 900 }),
  Object.freeze({ name: 'triple', maxPx: 1100 }),
]);

/** Container query vocabulary. Width buckets a component can opt into without a media query. */
export const CONTAINER_QUERY_SIZES: readonly number[] = Object.freeze([320, 480, 600, 768, 900, 1024, 1200]);

/** The query string a renderer asks for, given a breakpoint name. */
export function queryForBreakpoint(name: string): string {
  const bp = BREAKPOINTS.find((b) => b.name === name);
  if (bp === undefined) throw new LayoutResolutionError(`breakpoint ${name} is not declared`);
  return bp.maxPx === Infinity ? 'all' : `(max-width: ${bp.maxPx}px)`;
}

/** The container name active at a given viewport width. */
export function containerAt(widthPx: number): string {
  const match = BREAKPOINTS.find((b) => widthPx <= b.maxPx);
  const fallback = BREAKPOINTS[BREAKPOINTS.length - 1];
  if (fallback === undefined) throw new LayoutResolutionError('BREAKPOINTS is empty');
  return (match ?? fallback).container;
}

export class LayoutResolutionError extends Error {
  readonly reason_code = 'layout_token_unresolved' as const;
  constructor(message: string) {
    super(message);
    this.name = 'LayoutResolutionError';
  }
}
