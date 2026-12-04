import { isSecretKey, sanitize } from './secrets';
import type { FieldChange, PlanAction, ResourceChange } from './types';

type Rec = Record<string, unknown>;
type Step = string | number;

const isRec = (v: unknown): v is Rec => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Each resource keeps at most this many changed fields. The rest are counted in `omitted`. */
export const MAX_FIELD_CHANGES = 200;
/** Longer display values are cut, e.g. inline JSON policies. */
export const MAX_VALUE_LENGTH = 200;
/** Placeholder for a side that holds a value Terraform marked sensitive. The value itself is never kept. */
export const SENSITIVE_TEXT = '(sensitive value)';
/** Placeholder for a side whose key looks like a secret (`password`, `token`, `user_data`...). */
export const SECRET_TEXT = '(hidden)';

/** Null, missing and empty containers all mean "no value", as in Terraform's own plan output. */
function isEmpty(v: unknown): boolean {
  if (v === null || v === undefined) return true;
  if (Array.isArray(v)) return v.length === 0;
  return isRec(v) && Object.keys(v).length === 0;
}

/** True when an `after_unknown` value marks anything as unknown. */
function hasUnknown(v: unknown): boolean {
  if (v === true) return true;
  if (Array.isArray(v)) return v.some(hasUnknown);
  return isRec(v) && Object.values(v).some(hasUnknown);
}

/** Key-order independent JSON, used only to compare values inside this module. Never stored. */
function stableJson(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(stableJson).join(',')}]`;
  if (isRec(v)) {
    const keys = Object.keys(v).sort();
    return `{${keys.map((k) => `${JSON.stringify(k)}:${stableJson(v[k])}`).join(',')}}`;
  }
  return JSON.stringify(v) ?? 'null';
}

function truncate(text: string): string {
  return text.length > MAX_VALUE_LENGTH ? `${text.slice(0, MAX_VALUE_LENGTH - 1)}…` : text;
}

/** Display text for a value whose sensitive parts were already removed. */
function display(v: unknown): string {
  if (typeof v === 'string') return v === '' ? '""' : truncate(v);
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  return truncate(JSON.stringify(v) ?? 'null');
}

/** Display text for a value shown as one piece (scalars, or a container that changed type or became unknown). */
function summary(v: unknown, mask: unknown, otherMask: unknown): string {
  return display(sanitize(sanitize(v, mask), otherMask));
}

const IDENTIFIER = /^[A-Za-z_][A-Za-z0-9_-]*$/;

/** `["tags", "Name"]` -> `tags.Name`, `["ingress", 1, "from_port"]` -> `ingress[1].from_port`. */
export function formatPath(steps: readonly Step[]): string {
  let out = '';
  for (const step of steps) {
    if (typeof step === 'number') out += `[${step}]`;
    else if (IDENTIFIER.test(step)) out += out ? `.${step}` : step;
    else out += `[${JSON.stringify(step)}]`;
  }
  return out;
}

function kindOf(v: unknown): 'empty' | 'array' | 'object' | 'scalar' {
  if (v === null || v === undefined) return 'empty';
  if (Array.isArray(v)) return 'array';
  return isRec(v) ? 'object' : 'scalar';
}

/**
 * Pairs list elements for comparison. Identical elements match wherever they sit (Terraform sets have no order), so
 * removing one security group rule does not appear to change every rule after it. The rest pair up in order.
 */
function pairElements(before: unknown[], after: unknown[], afterUnknown: unknown[]) {
  const usedBefore = new Set<number>();
  const afterLength = Math.max(after.length, afterUnknown.length);
  const restAfter: number[] = [];
  const beforeKeys = before.map(stableJson);
  for (let j = 0; j < afterLength; j += 1) {
    const key = hasUnknown(afterUnknown[j]) ? undefined : stableJson(after[j]);
    const i = key === undefined ? -1 : beforeKeys.findIndex((k, idx) => !usedBefore.has(idx) && k === key);
    if (i >= 0) usedBefore.add(i);
    else restAfter.push(j);
  }
  const restBefore = before.map((_, i) => i).filter((i) => !usedBefore.has(i));
  const pairs: [number | undefined, number | undefined][] = [];
  for (let k = 0; k < Math.max(restBefore.length, restAfter.length); k += 1) {
    pairs.push([restBefore[k], restAfter[k]]);
  }
  return pairs;
}

interface Walk {
  replacePaths: Step[][];
  emit: (field: FieldChange) => void;
}

const isPrefix = (a: readonly Step[], b: readonly Step[]) =>
  a.length <= b.length && a.every((step, i) => step === b[i]);

function walk(
  w: Walk,
  steps: Step[],
  before: unknown,
  beforeMask: unknown,
  after: unknown,
  afterMask: unknown,
  afterUnknown: unknown,
) {
  const unknown = afterUnknown === true;
  const noBefore = isEmpty(before);
  const noAfter = isEmpty(after) && !unknown;
  if (noBefore && noAfter && !hasUnknown(afterUnknown)) return;

  const path = formatPath(steps);
  const forces = w.replacePaths.some((p) => p.length > 0 && (isPrefix(p, steps) || isPrefix(steps, p)));
  const extra = forces ? { forcesReplacement: true } : {};

  // A value that is sensitive on either side is hidden on both. Only "it changed" is reported, never the value.
  const last = steps[steps.length - 1];
  const sensitive = beforeMask === true || afterMask === true;
  const secret = typeof last === 'string' && isSecretKey(last);
  if (sensitive || secret) {
    if (!unknown && !noBefore && !noAfter && stableJson(before) === stableJson(after)) return;
    const text = sensitive ? SENSITIVE_TEXT : SECRET_TEXT;
    w.emit({
      path,
      ...(noBefore ? {} : { before: text }),
      ...(noAfter || unknown ? {} : { after: text }),
      hidden: sensitive ? 'sensitive' : 'secret',
      ...(unknown ? { unknown: true } : {}),
      ...extra,
    });
    return;
  }

  if (unknown) {
    w.emit({
      path,
      ...(noBefore ? {} : { before: summary(before, beforeMask, afterMask) }),
      unknown: true,
      ...extra,
    });
    return;
  }

  const b = kindOf(before);
  const a = kindOf(after);
  const kind = a === 'empty' ? b : b === 'empty' ? a : a === b ? a : 'mismatch';
  if (kind === 'object' || (kind === 'empty' && isRec(afterUnknown))) {
    const bo = isRec(before) ? before : {};
    const ao = isRec(after) ? after : {};
    const bm = isRec(beforeMask) ? beforeMask : {};
    const am = isRec(afterMask) ? afterMask : {};
    const au = isRec(afterUnknown) ? afterUnknown : {};
    const keys = new Set([...Object.keys(bo), ...Object.keys(ao)]);
    for (const [key, value] of Object.entries(au)) if (hasUnknown(value)) keys.add(key);
    for (const key of [...keys].sort()) walk(w, [...steps, key], bo[key], bm[key], ao[key], am[key], au[key]);
    return;
  }
  if (kind === 'array' || (kind === 'empty' && Array.isArray(afterUnknown))) {
    const ba = Array.isArray(before) ? before : [];
    const aa = Array.isArray(after) ? after : [];
    const bm = Array.isArray(beforeMask) ? beforeMask : [];
    const am = Array.isArray(afterMask) ? afterMask : [];
    const au = Array.isArray(afterUnknown) ? afterUnknown : [];
    for (const [i, j] of pairElements(ba, aa, au)) {
      walk(
        w,
        [...steps, j ?? i ?? 0],
        i === undefined ? undefined : ba[i],
        i === undefined ? undefined : bm[i],
        j === undefined ? undefined : aa[j],
        j === undefined ? undefined : am[j],
        j === undefined ? undefined : au[j],
      );
    }
    return;
  }
  if (stableJson(before) === stableJson(after)) return;
  w.emit({
    path,
    ...(noBefore ? {} : { before: summary(before, beforeMask, afterMask) }),
    ...(noAfter ? {} : { after: summary(after, afterMask, beforeMask) }),
    ...extra,
  });
}

/** Fields that force the replacement first, then ordinary changes, then values only known after apply. */
const rank = (f: FieldChange) => (f.forcesReplacement ? 0 : f.unknown && f.before === undefined ? 2 : 1);

/**
 * Turns one `resource_changes[].change` into display-safe field changes, like `terraform plan` output.
 * Values Terraform marked sensitive (on either side) and secret-looking keys are reported as hidden, without values.
 * Pure: never logs, and raw values never leave this function. Returns undefined for no-op and read.
 */
export function diffChange(change: Rec, action: PlanAction, reason?: unknown): ResourceChange | undefined {
  if (action !== 'create' && action !== 'update' && action !== 'delete' && action !== 'replace')
    return undefined;
  const replacePaths = (Array.isArray(change.replace_paths) ? change.replace_paths : [])
    .filter(Array.isArray)
    .map((p: unknown[]) => p.filter((s): s is Step => typeof s === 'string' || typeof s === 'number'));
  const fields: FieldChange[] = [];
  walk(
    { replacePaths, emit: (field) => fields.push(field) },
    [],
    change.before,
    change.before_sensitive,
    change.after,
    change.after_sensitive,
    change.after_unknown,
  );
  fields.sort((x, y) => rank(x) - rank(y));
  const actions = Array.isArray(change.actions) ? change.actions : [];
  return {
    ...(action === 'replace'
      ? { replaceOrder: actions[0] === 'create' ? 'create-first' : 'delete-first' }
      : {}),
    ...(typeof reason === 'string' && reason ? { reason } : {}),
    fields: fields.slice(0, MAX_FIELD_CHANGES),
    omitted: Math.max(0, fields.length - MAX_FIELD_CHANGES),
  };
}
