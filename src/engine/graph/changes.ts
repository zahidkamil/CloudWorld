import type { CloudResource } from './types';

/** The four changes Terraform can plan for a managed resource. */
export type ChangeKind = 'create' | 'update' | 'delete' | 'replace';
/** The Changes dropdown. `off` shows the world exactly as without the view. */
export type ChangeFilter = 'off' | 'all' | ChangeKind;

export const CHANGE_KINDS: readonly ChangeKind[] = ['create', 'update', 'delete', 'replace'];

/** Terraform's own plan symbols, shown next to every colour so colour is never the only cue. */
export const CHANGE_SYMBOL: Record<ChangeKind, string> = {
  create: '+',
  update: '~',
  delete: '-',
  replace: '-/+',
};

export const CHANGE_LABEL: Record<ChangeKind, string> = {
  create: 'Added',
  update: 'Modified',
  delete: 'Removed',
  replace: 'Replaced',
};

/** Screen-reader wording for a changed resource, e.g. "web-1, will be updated in place". */
export const CHANGE_VERB: Record<ChangeKind, string> = {
  create: 'will be created',
  update: 'will be updated in place',
  delete: 'will be destroyed',
  replace: 'will be replaced',
};

export function changeKindOf(resource: Pick<CloudResource, 'action'>): ChangeKind | null {
  const action = resource.action;
  return action === 'create' || action === 'update' || action === 'delete' || action === 'replace'
    ? action
    : null;
}

export function matchesChangeFilter(resource: Pick<CloudResource, 'action'>, filter: ChangeFilter): boolean {
  if (filter === 'off') return false;
  const kind = changeKindOf(resource);
  return kind !== null && (filter === 'all' || kind === filter);
}

export type ChangeCounts = Record<ChangeKind, number> & { total: number };

export function countChanges(resources: readonly Pick<CloudResource, 'action'>[]): ChangeCounts {
  const counts: ChangeCounts = { create: 0, update: 0, delete: 0, replace: 0, total: 0 };
  for (const r of resources) {
    const kind = changeKindOf(r);
    if (!kind) continue;
    counts[kind] += 1;
    counts.total += 1;
  }
  return counts;
}

/** Counts of the changes the filter shows, in Terraform order. Empty when the filter is off. */
export function visibleChangeCounts(
  resources: readonly Pick<CloudResource, 'action'>[],
  filter: ChangeFilter,
): { kind: ChangeKind; count: number }[] {
  if (filter === 'off') return [];
  const counts = countChanges(resources);
  return CHANGE_KINDS.filter((kind) => (filter === 'all' || filter === kind) && counts[kind] > 0).map(
    (kind) => ({ kind, count: counts[kind] }),
  );
}

/** Resources the filter tints, mapped to the change that picks their colour. Empty when the filter is off. */
export function changeTints(
  graph: { resources: readonly Pick<CloudResource, 'id' | 'action'>[] },
  filter: ChangeFilter,
): Map<string, ChangeKind> {
  const tints = new Map<string, ChangeKind>();
  if (filter === 'off') return tints;
  for (const r of graph.resources) {
    const kind = changeKindOf(r);
    if (kind && matchesChangeFilter(r, filter)) tints.set(r.id, kind);
  }
  return tints;
}
