// @ottili/foundation-design — subpath "./customization"
//
// Draft, preview, publish, roll back.
//
// The contract module decides what a draft may *say*; this module decides what a draft
// *produces*. That second half needs the token graph: a seed is three bytes, and whether the
// palette it generates keeps body text at 4.5:1 is only knowable after the ramp exists. Which is
// why validation resolves the theme and measures it, rather than checking the seed against a
// list of approved brand colours — a list that would reject a perfectly legible new colour and
// admit a pale one that happens to be on it.

import {
  admitsPublication,
  draftFindings,
  type DraftContext,
  type FoundationCustomizationCustomizationDraft,
  type FoundationCustomizationPublication,
  type FoundationCustomizationRollback,
  type FoundationCustomizationValidationFinding,
  type FoundationCustomizationValidationVerdict,
} from '@ottili/foundation-contracts/design';
import { PLATFORM_TOKENS } from './tokens.js';
import { auditContrast, resolveSeeded, THEMES, type Appearance } from './themes.js';

export const MODULE_ID = 'ottili.foundation.design/customization' as const;

/**
 * The appearances a draft is measured under.
 *
 * Both modes and both contrast levels. A palette validated only in light mode passes and then
 * fails for every person whose system is set to dark — and dark is where a re-seeded brand ramp
 * most often collapses, because the tenant picked the colour while looking at a white page.
 */
export const VALIDATION_APPEARANCES: readonly Appearance[] = Object.freeze([
  Object.freeze({
    mode: 'light',
    density: 'comfortable',
    contrast: 'standard',
    uiScale: 100,
    reducedMotion: false,
    direction: 'ltr',
  }),
  Object.freeze({
    mode: 'dark',
    density: 'comfortable',
    contrast: 'standard',
    uiScale: 100,
    reducedMotion: false,
    direction: 'ltr',
  }),
  Object.freeze({
    mode: 'light',
    density: 'comfortable',
    contrast: 'high',
    uiScale: 100,
    reducedMotion: false,
    direction: 'ltr',
  }),
  Object.freeze({
    mode: 'dark',
    density: 'comfortable',
    contrast: 'high',
    uiScale: 100,
    reducedMotion: false,
    direction: 'ltr',
  }),
]) as readonly Appearance[];

export interface ValidationInput {
  readonly draft: FoundationCustomizationCustomizationDraft;
  readonly currentRevision: string;
  readonly navigationItems: readonly string[];
  readonly now: Date;
}

/**
 * Validate a draft end to end.
 *
 * Shape and allowlist findings come from the contract module; contrast findings come from
 * resolving the draft's own seeds and measuring the result in all four appearances. The verdict
 * is `pass` only when nothing was found *and* something was measured, which is what
 * `admitsPublication` then re-checks at the publication boundary.
 */
export function validateDraft(input: ValidationInput): FoundationCustomizationValidationVerdict {
  const context: DraftContext = {
    ramps: PLATFORM_TOKENS.ramps,
    themes: THEMES,
    currentRevision: input.currentRevision,
    navigationItems: input.navigationItems,
  };
  const findings: FoundationCustomizationValidationFinding[] = [
    ...draftFindings(input.draft, context),
  ];

  let checkedPairs = 0;
  // A draft that already fails its allowlist is not resolved: re-seeding an unknown ramp would
  // throw, and a validator that crashed on invalid input would be a validator callers wrap in a
  // try/catch and then treat the catch as a pass.
  if (findings.length === 0) {
    for (const appearance of VALIDATION_APPEARANCES) {
      const { tokens, resolved } = resolveSeeded(
        input.draft.theme_id,
        appearance,
        input.draft.seeds,
      );
      for (const audit of auditContrast(tokens, resolved)) {
        checkedPairs += 1;
        if (audit.passes) continue;
        findings.push(
          Object.freeze({
            code: 'contrast_below_floor',
            severity: 'blocking',
            detail: `${audit.token} on ${audit.against} in ${appearance.mode}/${appearance.contrast}`,
            measured_ratio: audit.measured,
            required_ratio: audit.required,
          }),
        );
      }
    }
  }

  return Object.freeze({
    draft_digest: input.draft.content_digest,
    verdict: findings.length === 0 && checkedPairs > 0 ? 'pass' : 'fail',
    findings: Object.freeze(findings),
    checked_pairs: checkedPairs,
    checked_at: input.now.toISOString(),
  });
}

export class PublicationRefused extends Error {
  readonly reason_code: 'verdict_not_passing' | 'digest_mismatch' | 'supersedes_mismatch';
  constructor(
    reason: 'verdict_not_passing' | 'digest_mismatch' | 'supersedes_mismatch',
    detail: string,
  ) {
    super(`${reason}: ${detail}`);
    this.name = 'PublicationRefused';
    this.reason_code = reason;
  }
}

export interface PublishInput {
  readonly draft: FoundationCustomizationCustomizationDraft;
  readonly verdict: FoundationCustomizationValidationVerdict;
  readonly revision: string;
  readonly supersedes: string | null;
  readonly currentRevision: string | null;
  readonly actorId: string;
  readonly now: Date;
}

/**
 * Build a publication, or refuse.
 *
 * It throws rather than returning a result union. A caller that ignored a returned `null` would
 * publish nothing and report success; a caller that ignores a thrown error does not exist. The
 * three refusals are the three ways a publication could otherwise become a lie: a verdict that
 * did not pass, a verdict about a different draft, and a supersedes pointer that does not match
 * what is actually live.
 */
export function publish(input: PublishInput): FoundationCustomizationPublication {
  if (!admitsPublication(input.verdict)) {
    throw new PublicationRefused(
      'verdict_not_passing',
      `${input.verdict.findings.length} finding(s), ${input.verdict.checked_pairs} pair(s) measured`,
    );
  }
  if (input.verdict.draft_digest !== input.draft.content_digest) {
    throw new PublicationRefused(
      'digest_mismatch',
      `verdict covers ${input.verdict.draft_digest}, draft is ${input.draft.content_digest}`,
    );
  }
  if (input.supersedes !== input.currentRevision) {
    throw new PublicationRefused(
      'supersedes_mismatch',
      `supersedes ${input.supersedes ?? 'nothing'} but ${input.currentRevision ?? 'nothing'} is live`,
    );
  }
  return Object.freeze({
    revision: input.revision,
    company_id: input.draft.company_id,
    draft_id: input.draft.draft_id,
    supersedes: input.supersedes,
    validation: input.verdict,
    published_by: input.actorId,
    published_at: input.now.toISOString(),
    content_digest: input.draft.content_digest,
  }) as FoundationCustomizationPublication;
}

export class RollbackRefused extends Error {
  readonly reason_code: 'target_never_published' | 'target_is_current' | 'company_mismatch';
  constructor(
    reason: 'target_never_published' | 'target_is_current' | 'company_mismatch',
    detail: string,
  ) {
    super(`${reason}: ${detail}`);
    this.name = 'RollbackRefused';
    this.reason_code = reason;
  }
}

export interface RollbackInput {
  readonly companyId: string;
  readonly publications: readonly FoundationCustomizationPublication[];
  readonly toRevision: string;
  readonly currentRevision: string;
  readonly reason: FoundationCustomizationRollback['reason'];
  readonly rollbackId: string;
  readonly actorId: string;
  readonly now: Date;
}

/**
 * Roll back to a revision that was actually published before.
 *
 * The target must be in this company's publication history. A rollback that could name any
 * revision would be a way to install an unreviewed palette by pretending it is an old one —
 * and the accessibility floor would never see it, because rollback does not re-validate.
 */
export function rollback(input: RollbackInput): FoundationCustomizationRollback {
  const target = input.publications.find((p) => p.revision === input.toRevision);
  if (target === undefined) {
    throw new RollbackRefused(
      'target_never_published',
      `${input.toRevision} is not in the history`,
    );
  }
  if (target.company_id !== input.companyId) {
    throw new RollbackRefused('company_mismatch', `${input.toRevision} belongs to another company`);
  }
  if (input.toRevision === input.currentRevision) {
    throw new RollbackRefused('target_is_current', `${input.toRevision} is already live`);
  }
  return Object.freeze({
    rollback_id: input.rollbackId,
    company_id: input.companyId,
    from_revision: input.currentRevision,
    to_revision: input.toRevision,
    reason: input.reason,
    performed_by: input.actorId,
    performed_at: input.now.toISOString(),
  }) as FoundationCustomizationRollback;
}

/**
 * The effective appearance after a rollback.
 *
 * Rollback restores a publication that already passed validation, so the palette it installs is
 * one the floor has seen. That is the reason the target must come from history, stated as code
 * rather than as a comment: this function cannot produce a palette that was never validated,
 * because it can only return one that was published.
 */
export function effectiveAfterRollback(
  publications: readonly FoundationCustomizationPublication[],
  rollbackRecord: FoundationCustomizationRollback,
): FoundationCustomizationPublication | null {
  return publications.find((p) => p.revision === rollbackRecord.to_revision) ?? null;
}
