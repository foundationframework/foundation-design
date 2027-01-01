// @ottili/foundation-design — subpath "./states"
//
// What each of chapter 36's states means for a person looking at it: what it is called, what it
// offers, and how loudly a screen reader should say it.
//
// Both renderers use this. The DOM renderer turns a presentation into an element tree and the
// terminal renderer turns it into lines, but neither decides that a permission denial offers a
// retry button — because if they decided separately, one of them eventually would.

import {
  allowsMutation,
  allowsRetry,
  intentOf,
  type FeatureState,
  type FeatureStateName,
  type Intent,
} from '@ottili/foundation-contracts/renderer';

export const MODULE_ID = 'ottili.foundation.design/states' as const;

export type StateAction =
  | 'retry'
  | 'reload'
  | 'request_access'
  | 'view_entitlement'
  | 'view_approval'
  | 'clear_filters'
  | 'create_first'
  | 'reconnect'
  | 'wait'
  | 'report';

export interface StatePresentation {
  readonly state: FeatureStateName;
  readonly intent: Intent;
  readonly titleKey: string;
  readonly bodyKey: string;
  readonly icon: string;
  readonly action: StateAction | null;
  readonly allowsMutation: boolean;
  /**
   * How assertively the change is announced. `assertive` interrupts whatever a screen reader is
   * currently saying, which is right for a failure the person must act on and wrong for a list
   * that finished loading — an interface that interrupts on every state change is one people
   * turn the screen reader off for.
   */
  readonly announce: 'off' | 'polite' | 'assertive';
  /** Detail a support engineer needs. Never a stack trace, never a raw error string. */
  readonly detail: string | null;
  /**
   * A *safe* rendering of `detail` for blocked/denied states.
   *
   * `detail` above is for support engineers and carries internal identifiers — a capability id,
   * an approval id, a service id, a request id. Rendering it to a person who has been denied
   * access leaks the shape of the authorisation model: an unauthorised actor who can read
   * "capability:files.read" knows which permission to ask for. This field is the catalogue key
   * the renderer shows instead, so the catalogue owns what a person sees and the raw value
   * stays available to support tooling through `detail`.
   *
   * Non-blocked states leave it `null`: there is nothing to hide and nothing to translate.
   */
  readonly safeDetail: string | null;
}

const KEY = (name: string, part: string): string => `foundation.state.${name}.${part}`;
const SAFE = (name: string): string => `foundation.state.${name}.safe_detail`;

/**
 * Precedence when more than one state is true at once.
 *
 * Higher wins. The ordering encodes one judgement: a state that tells the person something
 * about their *access* outranks one that tells them about the *data*, and both outrank one that
 * tells them about the *transport*. Someone who lacks permission does not need to be told the
 * connection is slow — they need to be told they lack permission, or they will retry forever.
 */
export const STATE_PRECEDENCE: Readonly<Record<FeatureStateName, number>> = Object.freeze({
  contract_mismatch: 100,
  permission_denied: 95,
  entitlement_locked: 90,
  conflict: 85,
  approval_pending: 80,
  maintenance: 75,
  failed: 70,
  rate_limited: 65,
  degraded: 60,
  offline: 55,
  read_only: 50,
  stale: 40,
  partial: 35,
  loading: 30,
  empty: 20,
  ready: 0,
});

/**
 * Pick the state to render when several apply.
 *
 * Ties are impossible because the table has no repeated values, and that is checked by a test
 * rather than left to review — a tie would make the rendered state depend on argument order,
 * which is the kind of bug that reproduces only on the machine where the array came back sorted
 * differently.
 */
export function resolveState(candidates: readonly FeatureState[]): FeatureState {
  if (candidates.length === 0) return { state: 'ready' };
  let best: FeatureState = candidates[0] ?? { state: 'ready' };
  for (const candidate of candidates) {
    const here = STATE_PRECEDENCE[candidate.state] ?? 0;
    const there = STATE_PRECEDENCE[best.state] ?? 0;
    if (here > there) best = candidate;
  }
  return best;
}

/**
 * The presentation for one state.
 *
 * Every branch names a message key rather than a string. Foundation carries no product copy —
 * a component that shipped "Something went wrong" in English would be a product decision made
 * in a design system, and a German tenant would read it.
 */
export function presentState(state: FeatureState): StatePresentation {
  const base = {
    state: state.state,
    intent: intentOf(state),
    titleKey: KEY(state.state, 'title'),
    bodyKey: KEY(state.state, 'body'),
    allowsMutation: allowsMutation(state),
  } as const;

  switch (state.state) {
    case 'ready':
      return freeze({ ...base, icon: 'check', action: null, announce: 'off', detail: null, safeDetail: null });
    case 'loading':
      return freeze({ ...base, icon: 'spinner', action: null, announce: 'polite', detail: null, safeDetail: null });
    case 'empty':
      return freeze({
        ...base,
        icon: 'inbox',
        action: 'create_first',
        announce: 'polite',
        detail: null,
        safeDetail: null,
        bodyKey: state.reason_key ?? KEY('empty', 'body'),
      });
    case 'partial':
      return freeze({
        ...base,
        icon: 'partial',
        action: 'retry',
        announce: 'polite',
        detail: `missing: ${state.missing.join(', ')}`,
        safeDetail: null,
      });
    case 'stale':
      return freeze({
        ...base,
        icon: 'clock',
        action: 'reload',
        announce: 'polite',
        detail: `as of ${state.as_of}`,
        safeDetail: null,
      });
    case 'offline':
      return freeze({
        ...base,
        icon: 'offline',
        action: 'reconnect',
        announce: 'assertive',
        detail: null,
        safeDetail: null,
      });
    case 'permission_denied':
      return freeze({
        ...base,
        icon: 'lock',
        action: 'request_access',
        announce: 'assertive',
        detail: null,
        safeDetail: SAFE('permission_denied'),
        bodyKey: state.reason_key,
      });
    case 'entitlement_locked':
      return freeze({
        ...base,
        icon: 'upgrade',
        action: 'view_entitlement',
        announce: 'polite',
        detail: state.capability_id,
        safeDetail: SAFE('entitlement_locked'),
      });
    case 'approval_pending':
      return freeze({
        ...base,
        icon: 'approval',
        action: 'view_approval',
        announce: 'polite',
        detail: state.approval_id,
        safeDetail: SAFE('approval_pending'),
      });
    case 'rate_limited':
      return freeze({
        ...base,
        icon: 'throttle',
        action: 'wait',
        announce: 'assertive',
        detail: `retry after ${state.retry_after_seconds}s`,
        safeDetail: null,
      });
    case 'maintenance':
      return freeze({
        ...base,
        icon: 'maintenance',
        action: 'wait',
        announce: 'assertive',
        detail: state.until ?? null,
        safeDetail: null,
      });
    case 'degraded':
      return freeze({
        ...base,
        icon: 'degraded',
        action: allowsRetry(state) ? 'retry' : 'wait',
        announce: 'assertive',
        detail: state.service_id,
        safeDetail: SAFE('degraded'),
      });
    case 'contract_mismatch':
      return freeze({
        ...base,
        icon: 'contract',
        action: 'report',
        announce: 'assertive',
        detail: state.reason,
        safeDetail: SAFE('contract_mismatch'),
      });
    case 'conflict':
      return freeze({
        ...base,
        icon: 'conflict',
        action: 'reload',
        announce: 'assertive',
        detail: `expected ${state.expected_revision}, found ${state.actual_revision}`,
        safeDetail: SAFE('conflict'),
      });
    case 'read_only':
      return freeze({
        ...base,
        icon: 'read-only',
        action: null,
        announce: 'polite',
        detail: null,
        safeDetail: null,
        bodyKey: state.reason_key,
      });
    case 'failed':
      return freeze({
        ...base,
        icon: 'error',
        action: state.retryable ? 'retry' : 'report',
        announce: 'assertive',
        detail: state.request_id,
        safeDetail: SAFE('failed'),
      });
  }
}

function freeze(value: StatePresentation): StatePresentation {
  return Object.freeze(value);
}

/**
 * Whether a component may offer an action in this state.
 *
 * A grid in `read_only` still sorts and filters; it does not offer "delete". The distinction is
 * mutation, not interactivity, and collapsing the two produces the read-only page nobody can
 * even read comfortably because the search box is disabled too.
 */
export function permitsAction(state: FeatureState, mutating: boolean): boolean {
  if (!mutating) return state.state !== 'loading';
  return allowsMutation(state);
}
