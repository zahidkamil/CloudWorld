import { describe, expect, it } from 'vitest';
import type { PlanAction } from '@/engine/terraform/types';
import {
  changeKindOf,
  changeTints,
  countChanges,
  matchesChangeFilter,
  visibleChangeCounts,
  type ChangeFilter,
} from './changes';

const actions: PlanAction[] = ['create', 'update', 'update', 'delete', 'replace', 'no-op', 'read'];
const resources = actions.map((action, i) => ({ id: `r${i}`, action }));

describe('changes', () => {
  it('maps plan actions to the four change kinds', () => {
    expect(resources.map(changeKindOf)).toEqual([
      'create',
      'update',
      'update',
      'delete',
      'replace',
      null,
      null,
    ]);
  });

  it('counts each kind and the total', () => {
    expect(countChanges(resources)).toEqual({ create: 1, update: 2, delete: 1, replace: 1, total: 5 });
    expect(countChanges([]).total).toBe(0);
  });

  it('matches nothing when off, every change for all, and one kind otherwise', () => {
    const matching = (filter: ChangeFilter) =>
      resources.filter((r) => matchesChangeFilter(r, filter)).map((r) => r.id);
    expect(matching('off')).toEqual([]);
    expect(matching('all')).toEqual(['r0', 'r1', 'r2', 'r3', 'r4']);
    expect(matching('update')).toEqual(['r1', 'r2']);
    // Replaced resources are their own choice, not part of Removed.
    expect(matching('delete')).toEqual(['r3']);
    expect(matching('replace')).toEqual(['r4']);
  });

  it('tints only what the filter shows, with the kind that picks the colour', () => {
    expect(changeTints({ resources }, 'off').size).toBe(0);
    expect([...changeTints({ resources }, 'all').entries()]).toEqual([
      ['r0', 'create'],
      ['r1', 'update'],
      ['r2', 'update'],
      ['r3', 'delete'],
      ['r4', 'replace'],
    ]);
    expect([...changeTints({ resources }, 'create').keys()]).toEqual(['r0']);
  });

  it('lists the visible counts in Terraform order', () => {
    expect(visibleChangeCounts(resources, 'off')).toEqual([]);
    expect(visibleChangeCounts(resources, 'all')).toEqual([
      { kind: 'create', count: 1 },
      { kind: 'update', count: 2 },
      { kind: 'delete', count: 1 },
      { kind: 'replace', count: 1 },
    ]);
    expect(visibleChangeCounts(resources, 'update')).toEqual([{ kind: 'update', count: 2 }]);
    expect(visibleChangeCounts(resources.slice(5), 'all')).toEqual([]);
  });
});
