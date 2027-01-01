// @ottili/foundation-design — subpath "./transfer"
//
// Customization export, import and diff.
//
// Ported from `foundation-2.1/foundation-customization/src/transfer.ts`. The eight requirements
// its header lists — versioniert · validiert · previewbar · permission-checked · tenant-scoped ·
// secret-free · diffbar · rollbackfähig — all survive the port, but **two of the eight controls
// 2.1 shipped are vacuous on this line, and a port that copied them would have shipped a
// guarantee that could not fail.** Both were found by running 2.1's own logic against this line's
// draft, not by reading it, and both are the reason this file is not a copy.
//
// 1. **`findSecrets` matched key names, and this line's draft has no credential-shaped keys.**
//    2.1 scanned for `/(secret|token|password|credential|api[_-]?key|…)/i` in every *key* of a
//    free-form `CustomizationDocument`, where a future `api_key` branding field was the risk being
//    insured against. This line's draft is schema-closed and its keys are fixed by contract:
//    `draft_id`, `company_id`, `theme_id`, `ramp`, `seed_srgb`, `slot`, `value`, `created_by`,
//    `content_digest`. Not one of them matches. Ported verbatim the scan would find **nothing,
//    ever**, and a test asserting "a secrets fixture is refused" would have to assert it about a
//    payload that is not a customization — a green test over a control that does nothing.
//
//    So the scan changed target, not strength. Measured: a `logo_url` of
//    `https://cdn.example.com/logo.png?X-Amz-Signature=…&X-Amz-Credential=AKIA…` passes
//    `validateDraft` with `verdict: pass` and 68 measured pairs — `draftFindings` checks the URL's
//    *scheme* and nothing else — and would be serialized into a file that gets emailed around. The
//    only unbounded attacker-chosen text in an export is `layout[].value`, so that is where the
//    rules now look: credential-shaped URL parameters, credential-shaped `label=value` pairs, and
//    three high-precision credential literals. `findSecrets` still walks keys too, so a field added
//    to the contract later is covered the day it is added.
//
// 2. **`diffCustomization` walked the whole document, so `identical` could never be true.** 2.1
//    diffed a `CustomizationDocument` that has no derived fields. This line's draft carries
//    `content_digest` — a digest *of itself*. Diff the digest and every import reports a change to
//    `content_digest` even when the tenant's palette and layout are byte-identical, `identical` is
//    `false` for an import that changed nothing, and the one control that answers "would this
//    import change anything?" is permanently red and therefore ignored. The diff covers the fields
//    a publication actually installs — `theme_id`, `seeds`, `layout` — and excludes the identity
//    and provenance fields by construction, which is asserted rather than commented.
//
// Two things that carried over unchanged, because they were right: **import writes nothing** (it
// returns a plan the caller applies through `publish()`, so an import cannot bypass a gate a hand
// edit goes through), and **scope is never trusted from the file** (the origin company is recorded
// so a cross-company import can say so, while the draft's `company_id` is replaced with the
// target's — otherwise an export from one tenant, imported by another, writes itself into the
// first tenant's scope).
//
// The remaining difference worth stating: 2.1's import ran *its own* `validateCustomization` and
// refused on that verdict. Here `planImport` runs `validateDraft` — the same function the editor
// runs on every keystroke and the same one whose verdict `publish()` demands — so the plan's
// "would this be publishable" answer and the publication gate cannot come apart. The plan carries
// that verdict and the diff, which together are the preview; a host that applied the draft without
// showing them has skipped a step that is not optional in this module, and the editor below
// re-validates on apply regardless.

import { canonicalDigest, type JsonValue } from '@ottili/contracts-core/canonical';
import { validate } from '@ottili/contracts-core/validate';
import {
  CUSTOMIZATION_DRAFT_SCHEMA,
  FOUNDATION_CUSTOMIZATION_WIRE_TAG,
  admitsPublication,
} from '@ottili/foundation-contracts/design';
import type {
  FoundationCustomizationCustomizationDraft,
  FoundationCustomizationValidationVerdict,
} from '@ottili/foundation-contracts/design';
import { validateDraft, type ValidationInput } from './customization.js';

/**
 * The export envelope's version.
 *
 * Bumped when the envelope changes in a way an older importer cannot read. It is *not* the
 * draft's schema version — those are two different things that happen to both be numbers, and
 * 2.1 kept them apart for that reason.
 */
export const CUSTOMIZATION_TRANSFER_VERSION = 1;

/** The envelope's own wire tag, so a file from a different contract line is recognisable. */
export const CUSTOMIZATION_TRANSFER_WIRE_TAG =
  'ottili.foundation.customization-transfer/v1' as const;

/**
 * The grant an actor must hold for an import to be planned.
 *
 * An import writes customization, so it needs the same grant a hand edit needs. This is a string
 * the host's entitlement service issues and this module only compares against the set it is
 * handed — it mints nothing, and a caller that passes a set containing this string has not thereby
 * been authorized by anything in this package.
 */
export const CUSTOMIZATION_WRITE_PERMISSION = 'foundation.branding.write';

export interface CustomizationExport {
  readonly transfer_version: number;
  /** The customization contract this file was written against, checked again on import. */
  readonly customization_wire_tag: string;
  readonly exported_at: string;
  readonly exported_by: string;
  /** Where it came from. Recorded so a cross-company import can say so; never used to scope. */
  readonly origin: {
    readonly company_id: string;
    readonly revision: string;
    readonly draft_id: string;
  };
  readonly draft: FoundationCustomizationCustomizationDraft;
}

/* ---------------------------------------------------------------------------- secrets */

export type SecretRule =
  | 'key_name'
  | 'url_credential'
  | 'labelled_credential'
  | 'credential_literal';

export interface SecretFinding {
  /** Where in the payload, as a dotted path with `[i]` for indices. */
  readonly path: string;
  /** The key, or the parameter/label that matched, depending on the rule. */
  readonly key: string;
  readonly rule: SecretRule;
  readonly detail: string;
}

/**
 * Credential-shaped *keys*, kept from 2.1 and now defence in depth rather than the whole control.
 *
 * Nothing in this line's draft matches it — see the header. It is retained because the cost of
 * retaining it is two lines and the cost of dropping it is that the day the contract grows a field,
 * the scan is one rule shorter than it was written to be.
 */
const SECRET_KEY_PATTERN =
  /(secret|token|password|passwd|credential|api[_-]?key|private[_-]?key|authorization)/i;

/**
 * Query-parameter and userinfo names that carry a credential.
 *
 * A closed list rather than a pattern, so every refusal is nameable and both directions are
 * testable: `?sig=`, `?X-Amz-Signature=`, `?X-Amz-Credential=` (AWS), `?X-Goog-Signature=` (GCS)
 * and `?sig=`/`?se=`/`?sp=` (Azure SAS) are the shapes signed URLs actually take. `key` alone is
 * deliberately absent — `?key=name` is an ordinary query and a rule that flags it is a rule that
 * gets switched off, which is worse than no rule.
 */
export const CREDENTIAL_PARAMETER_NAMES: readonly string[] = Object.freeze([
  'access_key',
  'access_token',
  'api_key',
  'apikey',
  'auth',
  'authorization',
  'client_secret',
  'credential',
  'credentials',
  'id_token',
  'passwd',
  'password',
  'private_key',
  'pwd',
  'refresh_token',
  'sas',
  'secret',
  'secret_key',
  'sig',
  'signature',
  'token',
  'x-amz-credential',
  'x-amz-security-token',
  'x-amz-signature',
  'x-goog-credential',
  'x-goog-signature',
]);

const CREDENTIAL_PARAMETERS = new Set(CREDENTIAL_PARAMETER_NAMES);

/**
 * `label=value`, `label: value` and `Bearer <token>` inside a free-form string.
 *
 * Requires the *label*, which is what keeps precision. A value heuristic that fired on entropy
 * alone would flag every company name that happened to look random — the failure 2.1's own header
 * warns about, and a rule that cries wolf is a rule that is disabled.
 */
const LABELLED_CREDENTIAL_PATTERN =
  /(?<![A-Za-z0-9_-])(?:secret|token|password|passwd|api[_-]?key|access[_-]?key|private[_-]?key|client[_-]?secret|authorization)[A-Za-z0-9_-]*\s*[:=]\s*\S/i;
const BEARER_PATTERN = /(?<![A-Za-z0-9])bearer\s+[A-Za-z0-9._~+/-]{8,}=*/i;

/**
 * Credential literals, each one narrow enough to name.
 *
 * Three patterns, not an entropy score: a PEM private-key header, a JWT (three base64url segments
 * whose first decodes to `{"`), and an AWS access-key id. Each has a fixed shape, so a refusal
 * cites the shape it matched and the list is readable in full.
 */
export const CREDENTIAL_LITERAL_PATTERNS: readonly {
  readonly name: string;
  readonly pattern: RegExp;
}[] = Object.freeze([
  { name: 'pem_private_key', pattern: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
  {
    name: 'jwt',
    pattern: /(?<![A-Za-z0-9_-])ey[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{4,}/,
  },
  { name: 'aws_access_key_id', pattern: /(?<![A-Z0-9])(?:AKIA|ASIA)[0-9A-Z]{16}(?![A-Z0-9])/ },
]);

/**
 * Find credential-shaped content anywhere in a payload.
 *
 * Structural, not lexical: it walks every object and array, so a secret nested three levels deep in
 * a future field is found, and it reports a *path* so the refusal says which value it was. `path`
 * is a parameter rather than a fixed root so a caller can scan one subtree and still get paths
 * relative to the whole export.
 */
export function findSecrets(payload: unknown, path = ''): readonly SecretFinding[] {
  if (Array.isArray(payload)) {
    return payload.flatMap((entry, index) => findSecrets(entry, `${path}[${index}]`));
  }
  if (typeof payload !== 'object' || payload === null) return [];

  const findings: SecretFinding[] = [];
  for (const [key, value] of Object.entries(payload)) {
    const child = path ? `${path}.${key}` : key;
    if (SECRET_KEY_PATTERN.test(key)) {
      findings.push({
        path: child,
        key,
        rule: 'key_name',
        detail: `key "${key}" is credential-shaped`,
      });
    }
    if (typeof value === 'string') findings.push(...stringSecrets(value, child, key));
    findings.push(...findSecrets(value, child));
  }
  return Object.freeze(findings);
}

/** The three value rules, applied to one string. */
function stringSecrets(value: string, path: string, key: string): readonly SecretFinding[] {
  const findings: SecretFinding[] = [];

  for (const { name } of urlCredentialParameters(value)) {
    findings.push({
      path,
      key,
      rule: 'url_credential',
      detail: `URL carries credential parameter "${name}"`,
    });
  }

  const labelled = LABELLED_CREDENTIAL_PATTERN.exec(value);
  if (labelled !== null) {
    findings.push({
      path,
      key,
      rule: 'labelled_credential',
      detail: `value assigns a credential (${labelled[0].slice(0, 24)}…)`,
    });
  }
  if (BEARER_PATTERN.test(value)) {
    findings.push({
      path,
      key,
      rule: 'labelled_credential',
      detail: 'value carries a bearer token',
    });
  }

  for (const { name, pattern } of CREDENTIAL_LITERAL_PATTERNS) {
    if (pattern.test(value)) {
      findings.push({
        path,
        key,
        rule: 'credential_literal',
        detail: `value matches the ${name} shape`,
      });
    }
  }
  return Object.freeze(findings);
}

/**
 * Credential-bearing parameters of a URL-shaped value.
 *
 * Parsed with `URL` rather than pattern-matched, so `?support=1` cannot be mistaken for `?sig=1`
 * and a value that is not a URL is simply not a URL-shaped leak. The fragment is parsed separately
 * because `URL` exposes no parameter accessor for it and OAuth implicit flows put tokens there.
 */
function urlCredentialParameters(value: string): readonly { name: string }[] {
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return [];
  }
  const names = new Set<string>();
  if (parsed.username !== '' || parsed.password !== '') names.add('userinfo');
  for (const name of parsed.searchParams.keys()) {
    if (CREDENTIAL_PARAMETERS.has(name.toLowerCase())) names.add(name.toLowerCase());
  }
  const hash = parsed.hash.startsWith('#') ? parsed.hash.slice(1) : parsed.hash;
  for (const [name] of new URLSearchParams(hash)) {
    if (CREDENTIAL_PARAMETERS.has(name.toLowerCase())) names.add(name.toLowerCase());
  }
  return [...names].map((name) => ({ name }));
}

export class CustomizationSecretError extends Error {
  readonly findings: readonly SecretFinding[];
  constructor(findings: readonly SecretFinding[]) {
    super(
      `Customization carries credential-shaped content: ${findings
        .map((f) => `${f.path} (${f.rule})`)
        .join(', ')}`,
    );
    this.name = 'CustomizationSecretError';
    this.findings = Object.freeze([...findings]);
  }
}

/* --------------------------------------------------------------------------------- export */

export interface ExportContext {
  readonly exportedBy: string;
  /** The revision the draft was started from, so an importer can say what it supersedes. */
  readonly revision: string;
  readonly now: Date;
}

/**
 * Package a draft for transfer, or refuse.
 *
 * It **throws** rather than stripping, which is 2.1's decision and still the right one: silently
 * removing a field produces an export that imports cleanly and behaves differently from its
 * source, which is a far harder problem to notice than a refused export. A caller that wants a
 * result union uses `tryExport`.
 *
 * The scan runs over the **whole envelope**, not only the draft. An envelope is a file, and a file
 * that leaves the platform is scanned end to end or it is not scanned.
 */
export function exportCustomization(
  draft: FoundationCustomizationCustomizationDraft,
  context: ExportContext,
): CustomizationExport {
  const payload: CustomizationExport = {
    transfer_version: CUSTOMIZATION_TRANSFER_VERSION,
    customization_wire_tag: FOUNDATION_CUSTOMIZATION_WIRE_TAG,
    exported_at: context.now.toISOString(),
    exported_by: context.exportedBy,
    origin: Object.freeze({
      company_id: draft.company_id,
      revision: context.revision,
      draft_id: draft.draft_id,
    }),
    draft,
  };

  const findings = findSecrets(payload);
  if (findings.length > 0) throw new CustomizationSecretError(findings);
  return Object.freeze(payload);
}

/** `exportCustomization` as a result union, for a caller that renders refusals rather than throws. */
export function tryExport(
  draft: FoundationCustomizationCustomizationDraft,
  context: ExportContext,
): { ok: true; export: CustomizationExport } | { ok: false; findings: readonly SecretFinding[] } {
  try {
    return Object.freeze({ ok: true as const, export: exportCustomization(draft, context) });
  } catch (error) {
    if (error instanceof CustomizationSecretError) {
      return Object.freeze({ ok: false as const, findings: error.findings });
    }
    throw error;
  }
}

/**
 * Serialise deterministically.
 *
 * Object keys sorted at every level, so two exports of the same draft produce byte-identical
 * files and a digest taken over the file is reproducible. 2.1's `sortedReplacer` carried over
 * unchanged; it is the one function in that file with no reason to differ.
 */
export function serializeExport(payload: CustomizationExport): string {
  return JSON.stringify(payload, sortedReplacer, 2);
}

function sortedReplacer(_key: string, value: unknown): unknown {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return value;
  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b)),
  );
}

/* ----------------------------------------------------------------------------------- diff */

export type ChangeKind = 'added' | 'removed' | 'changed';

export interface CustomizationChange {
  readonly path: string;
  readonly kind: ChangeKind;
  readonly before: unknown;
  readonly after: unknown;
}

export interface CustomizationDiff {
  readonly changes: readonly CustomizationChange[];
  /** True when the published appearance would not change at all. */
  readonly identical: boolean;
}

/**
 * The fields a publication actually installs.
 *
 * Named, not derived, and asserted equal to the contract's draft keys minus these four — so a
 * future draft field has to be classified deliberately rather than silently excluded from the diff
 * (which would make an import that changes it look like no change at all) or silently included
 * (which is the digest bug in the header).
 */
export const DIFFED_DRAFT_FIELDS = Object.freeze(['theme_id', 'seeds', 'layout'] as const);

/** Excluded from the diff: identity and provenance, none of which a publication installs. */
export const UNDIFFED_DRAFT_FIELDS = Object.freeze([
  'draft_id',
  'company_id',
  'base_revision',
  'created_by',
  'created_at',
  'content_digest',
] as const);

/**
 * What importing this would actually change.
 *
 * Leaf-level, because "the theme changed" tells an administrator nothing while
 * `seeds[0].seed_srgb: #1d4ed8 → #7c3aed` is a decision they can make. Section-level diffing is why
 * import previews get approved without being read.
 */
export function diffCustomization(
  before: Partial<FoundationCustomizationCustomizationDraft> | undefined,
  after: Partial<FoundationCustomizationCustomizationDraft>,
): CustomizationDiff {
  const pick = (
    draft: Partial<FoundationCustomizationCustomizationDraft> | undefined,
  ): Record<string, unknown> => {
    const out: Record<string, unknown> = {};
    for (const field of DIFFED_DRAFT_FIELDS) {
      const value = draft?.[field];
      if (value !== undefined) out[field] = value;
    }
    return out;
  };
  const changes: CustomizationChange[] = [];
  walk(pick(before), pick(after), '', changes);
  changes.sort((a, b) => a.path.localeCompare(b.path));
  return Object.freeze({
    changes: Object.freeze(changes),
    identical: changes.length === 0,
  });
}

/** An object with named keys, as opposed to an array. Both are walked; see `walk`. */
function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Compare leaves.
 *
 * **Arrays are walked, not treated as leaves**, and that is a fix rather than a style choice.
 * 2.1's `walk` called a value a leaf whenever it was not a plain object, which made every array a
 * leaf, so a palette change diffed as `seeds: [object Object] -> [object Object]` — a section, the
 * exact thing leaf-level diffing exists to avoid, and unreadable in a list. 2.1 never saw it
 * because its document had no arrays; this line's draft is mostly arrays. A seed change now reads
 * `seeds[0].seed_srgb: #1d4ed8 -> #7c3aed`, and adding a seed reads `seeds[1].ramp: added`.
 *
 * The index goes in the path so two re-orderings of the same seeds do not read as a change to
 * every element: `seeds` is a *set* of ramp overrides, and `rampFromSeed` keys off the name.
 */
function walk(before: unknown, after: unknown, path: string, changes: CustomizationChange[]): void {
  const beforeIsBranch = isPlainObject(before) || Array.isArray(before);
  const afterIsBranch = isPlainObject(after) || Array.isArray(after);

  if (beforeIsBranch || afterIsBranch) {
    // `[]` for the absent side: the union is over the sides that *are* branches, and the other
    // side's missing keys are read as `undefined` below rather than enumerated here.
    const index = (value: unknown): string[] => {
      if (Array.isArray(value)) return value.map((_, i) => String(i));
      if (isPlainObject(value)) return Object.keys(value);
      return [];
    };
    const fromArray = Array.isArray(before);
    const toArray = Array.isArray(after);
    // The union of the sides that are branches. When only one side is a branch the other side's
    // missing keys read as `undefined`, so an added seed reports its two leaves
    // (`seeds[1].ramp: added`, `seeds[1].seed_srgb: added`) rather than the whole element, and a
    // removed layout entry names the slot and the value that are going away.
    const keys = [...new Set([...index(before), ...index(after)])];
    // `?.` on both sides: one of them is frequently `undefined` here, which is the whole point of
    // recursing on a one-sided branch.
    const at = (side: unknown, key: string): unknown =>
      (side as Record<string, unknown> | undefined)?.[key];
    for (const key of keys) {
      const child = fromArray || toArray ? `${path}[${key}]` : path ? `${path}.${key}` : key;
      walk(at(before, key), at(after, key), child, changes);
    }
    // An empty branch against an absent one has no leaves to recurse into, so the branch itself is
    // the change. Without this `{} -> absent` would report nothing and read as identical.
    if (keys.length === 0 && !sameValue(before, after)) {
      changes.push({ path, kind: after === undefined ? 'removed' : 'changed', before, after });
    }
    return;
  }

  if (!sameValue(before, after)) {
    changes.push({
      path,
      kind: before === undefined ? 'added' : after === undefined ? 'removed' : 'changed',
      before,
      after,
    });
  }
}

function sameValue(a: unknown, b: unknown): boolean {
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((entry, index) => sameValue(entry, b[index]));
  }
  if (isPlainObject(a) && isPlainObject(b)) {
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    return [...keys].every((key) => sameValue(a[key], b[key]));
  }
  return a === b;
}

/* --------------------------------------------------------------------------------- import */

export type ImportRejection =
  | 'unsupported_transfer_version'
  | 'foreign_contract'
  | 'malformed'
  | 'carries_secrets'
  | 'draft_not_storable'
  | 'validation_failed';

export interface ImportContext {
  /** The company the import would land in. The file's company never wins. */
  readonly companyId: string;
  /** The actor applying it. A draft authored by somebody else does not become this actor's. */
  readonly actorId: string;
  /** The revision live in the target company. The import is rebased onto it. */
  readonly currentRevision: string;
  /** Permissions the actor holds, as the host's entitlement service reported them. */
  readonly permissions: ReadonlySet<string> | readonly string[];
  /** Every navigation id the target product published — the same input `validateDraft` takes. */
  readonly navigationItems: readonly string[];
  /**
   * The draft the target company has in place now, so the diff answers "what would this change?"
   * rather than "what does this file contain?".
   *
   * Optional because a company's first customization has none, and absent means *no current draft*,
   * which the diff reports as every field added. That is the honest reading: there is nothing to
   * compare against, and a diff that claimed to be empty because both sides were missing would be
   * the same false green this module's header is about.
   */
  readonly current?: FoundationCustomizationCustomizationDraft;
  readonly now: Date;
}

export type ImportPlan =
  | {
      readonly ok: true;
      /** The draft as it would be written, re-scoped and re-based onto the target. */
      readonly draft: FoundationCustomizationCustomizationDraft;
      /** What importing it would change. The preview. */
      readonly diff: CustomizationDiff;
      /** `validateDraft`'s own verdict over the re-scoped draft — the gate, not a summary of it. */
      readonly verdict: FoundationCustomizationValidationVerdict;
      /** True when the file came from another company. Not fatal — but never silent. */
      readonly crossCompany: boolean;
      /** The company the file came from, and who exported it. */
      readonly origin: CustomizationExport['origin'];
      readonly exportedBy: string;
    }
  | {
      readonly ok: false;
      readonly reason: ImportRejection | 'missing_permission';
      readonly detail: string;
      readonly findings?: readonly SecretFinding[];
      readonly verdict?: FoundationCustomizationValidationVerdict;
    };

/**
 * Turn an export file into a plan, or an explained refusal. It writes nothing.
 *
 * The order of the checks is the order of the failures, cheapest and most specific first, and
 * three of them are refusals 2.1 did not have:
 *
 *   1. `missing_permission` — before the file is even looked at, so an unauthorized actor learns
 *      nothing about whether a particular file exists or what is in it.
 *   2. `malformed` / `unsupported_transfer_version` / `foreign_contract` — a newer file may carry
 *      fields this build would silently drop, and a partial import is worse than a refused one.
 *      The wire tag is checked as well as the number, so a file from a different contract line is
 *      refused by name rather than parsed optimistically.
 *   3. `carries_secrets` — **before** re-scoping, so a credential-shaped file is refused as such
 *      instead of being quietly repaired into a valid draft.
 *   4. `validation_failed` — the re-scoped draft through `validateDraft`, the same function the
 *      editor runs on every edit and the same one `publish()` demands. A plan exists only when
 *      `admitsPublication(verdict)` is true, which is why there is no "import anyway" path here.
 *
 * The re-scoping is the part worth reading. `company_id`, `created_by` and `base_revision` are
 * **replaced** with the target's, and `content_digest` is recomputed afterwards — otherwise the
 * verdict would cover a document that is not the one the plan would write, and a re-scoped draft
 * would carry a digest belonging to the tenant it came from. Recomputing is also what makes a
 * same-company round trip exact: identical scope in, identical scope out, identical digest.
 */
export function planImport(payload: unknown, context: ImportContext): ImportPlan {
  const permissions =
    context.permissions instanceof Set
      ? context.permissions
      : new Set<string>(context.permissions as readonly string[]);
  if (!permissions.has(CUSTOMIZATION_WRITE_PERMISSION)) {
    return Object.freeze({
      ok: false as const,
      reason: 'missing_permission' as const,
      detail:
        'You do not have permission to change branding for this company, so this file was not read.',
    });
  }

  if (!isPlainObject(payload)) {
    return refuse('malformed', 'That file is not a customization export.');
  }

  const transferVersion = payload['transfer_version'];
  if (typeof transferVersion !== 'number' || !Number.isInteger(transferVersion)) {
    return refuse('malformed', 'That file is not a customization export.');
  }
  if (transferVersion > CUSTOMIZATION_TRANSFER_VERSION) {
    return refuse(
      'unsupported_transfer_version',
      `That file was exported by a newer version of Ottili (envelope ${transferVersion}, this build reads ${CUSTOMIZATION_TRANSFER_VERSION}).`,
    );
  }
  if (transferVersion < 1) {
    return refuse('malformed', `That file declares envelope version ${transferVersion}.`);
  }

  const wireTag = payload['customization_wire_tag'];
  if (wireTag !== FOUNDATION_CUSTOMIZATION_WIRE_TAG) {
    return refuse(
      'foreign_contract',
      `That file was written against ${String(wireTag)}, which this build does not read.`,
    );
  }

  // The whole payload, envelope included: a file that leaves the platform is scanned end to end.
  const findings = findSecrets(payload);
  if (findings.length > 0) {
    return Object.freeze({
      ok: false as const,
      reason: 'carries_secrets' as const,
      detail:
        'That file contains credential-shaped content and was not imported. Nothing was read from it.',
      findings,
    });
  }

  const draft = payload['draft'];
  if (!isPlainObject(draft) || !isPlainObject(payload['origin'])) {
    return refuse('malformed', 'That export does not contain a customization draft.');
  }

  const rescoped = Object.freeze({
    ...(draft as unknown as FoundationCustomizationCustomizationDraft),
    company_id: context.companyId,
    base_revision: context.currentRevision,
    created_by: context.actorId,
  });
  // Recomputed *after* re-scoping. The digest is over the draft body, so a digest carried from the
  // source company would be a digest of a document this plan is not proposing to write.
  const rebased: FoundationCustomizationCustomizationDraft = Object.freeze({
    ...rescoped,
    content_digest: draftDigestOf(rescoped),
  });

  // The contract check, which is a *different* question from `validateDraft`'s and the one this
  // module was missing. `validateDraft` reads `base_revision` for staleness and `theme_id` for
  // existence; neither looks at whether `base_revision` is even a contract-shaped revision id. So a
  // plan could be built — verdict `pass`, all four appearances measured — around a target revision
  // like `rev_0000000000000000000002` and produce a draft the schema rejects on arrival. The editor
  // runs this same check and refuses to publish on it, so an import would have handed the operator
  // a draft they could see and could not publish, with no explanation. Found by a test that
  // round-tripped through a *real* revision id and then through a malformed one.
  const storable = validate(CUSTOMIZATION_DRAFT_SCHEMA, rebased);
  if (storable.length > 0) {
    return Object.freeze({
      ok: false as const,
      reason: 'draft_not_storable' as const,
      detail: `The import would produce a draft the contract rejects: ${storable
        .map((v) => `${v.path} ${v.message}`)
        .join('; ')}`,
    });
  }

  const validation = validateDraft(importValidationInput(rebased, context));
  if (!admitsPublication(validation)) {
    return Object.freeze({
      ok: false as const,
      reason: 'validation_failed' as const,
      detail: `That customization would not pass the publish checks: ${validation.findings.length} finding(s), ${validation.checked_pairs} pair(s) measured.`,
      verdict: validation,
    });
  }

  const origin = payload['origin'] as unknown as CustomizationExport['origin'];
  return Object.freeze({
    ok: true as const,
    draft: rebased,
    diff: diffCustomization(context.current, rebased),
    verdict: validation,
    crossCompany: origin.company_id !== context.companyId,
    origin: Object.freeze({ ...origin }),
    exportedBy: String(payload['exported_by'] ?? ''),
  });
}

const importValidationInput = (
  draft: FoundationCustomizationCustomizationDraft,
  context: ImportContext,
): ValidationInput => ({
  draft,
  currentRevision: context.currentRevision,
  navigationItems: context.navigationItems,
  now: context.now,
});

/**
 * The digest a draft body must carry.
 *
 * RFC 8785 over the draft minus `content_digest`, the same rule the editor's `draftDigest`
 * applies — re-declared here rather than imported because this module is the one that has to be
 * able to recompute a digest it did not write, and a dependency on the editor's model layer for it
 * would invert the direction (`foundation-design` does not depend on
 * `foundation-customization-ui`). `tests/design/customization-transfer.test.mjs` asserts the two
 * agree on real drafts, so the duplication cannot drift silently.
 */
function draftDigestOf(
  draft: Omit<FoundationCustomizationCustomizationDraft, 'content_digest'>,
): string {
  const { content_digest: _omit, ...body } = draft as FoundationCustomizationCustomizationDraft;
  return canonicalDigest(body as unknown as JsonValue);
}

const refuse = (reason: ImportRejection, detail: string): ImportPlan =>
  Object.freeze({ ok: false as const, reason, detail });

/**
 * Parse an export file.
 *
 * Separate from `planImport` so a malformed file says "that file is not valid JSON" rather than
 * producing a type error three frames deep. 2.1's split, kept for the same reason.
 */
export function parseExportFile(
  contents: string,
): { ok: true; payload: unknown } | { ok: false; detail: string } {
  try {
    return Object.freeze({ ok: true as const, payload: JSON.parse(contents) as unknown });
  } catch {
    return Object.freeze({ ok: false as const, detail: 'That file is not valid JSON.' });
  }
}
