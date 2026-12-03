import { describe, expect, it } from 'vitest';
import multi from '@/samples/multi-region.plan.json';
import single from '@/samples/single-az.plan.json';
import { importPlan } from '@/engine/graph/importPlan';
import { layoutGraph } from '@/engine/layout/layout';
import type { LibraryFill } from '@/themes/library';
import { assignFill, FILL, planFill } from './fillPlan';

const layoutOf = (plan: unknown) => {
  const result = importPlan(JSON.stringify(plan));
  if (!result.ok) throw new Error('sample failed to import');
  return layoutGraph(result.graph);
};

const fill: LibraryFill = {
  path: { color: '#d6cfbf', width: 1.1 },
  density: { edge: 0.9, open: 0.6 },
  items: [
    { file: 'models/fill-a.glb', zone: 'open', weight: 3, scale: 0.4 },
    { file: 'models/fill-b.glb', zone: 'open', weight: 1, scale: 0.4 },
    { file: 'models/fill-edge.glb', zone: 'edge', weight: 1, scale: 0.4 },
    { file: 'models/fill-any.glb', zone: 'any', weight: 1, scale: 0.4 },
  ],
};

describe('planFill', () => {
  const layout = layoutOf(multi);
  const plan = planFill(layout);

  it('is deterministic', () => {
    expect(planFill(layout)).toEqual(plan);
    expect(planFill(layoutOf(multi))).toEqual(plan);
  });

  it('fills a good share of the free ground in both zones', () => {
    expect(plan.spots.length).toBeGreaterThan(60);
    expect(plan.spots.filter((s) => s.zone === 'edge').length).toBeGreaterThan(15);
    expect(plan.spots.filter((s) => s.zone === 'open').length).toBeGreaterThan(15);
    expect(plan.paths.length).toBeGreaterThan(0);
  });

  it('keeps every spot on its island, clear of every district and every landmark', () => {
    for (const spot of plan.spots) {
      const island = layout.islands.find((i) => i.id === spot.islandId)!;
      expect(Math.abs(spot.x - island.x)).toBeLessThan(island.width / 2 - FILL.borderInset + 1e-6);
      expect(Math.abs(spot.z - island.z)).toBeLessThan(island.depth / 2 - FILL.borderInset + 1e-6);
      for (const d of layout.districts) {
        const inDistrict =
          Math.abs(spot.x - d.x) < d.width / 2 + FILL.districtClear &&
          Math.abs(spot.z - d.z) < d.depth / 2 + FILL.districtClear;
        expect(inDistrict, `${spot.x},${spot.z} is inside ${d.id}`).toBe(false);
      }
      for (const lot of layout.lots) expect(Math.hypot(spot.x - lot.x, spot.z - lot.z)).toBeGreaterThan(2);
    }
  });

  it('keeps spots clear of the paths that link districts', () => {
    for (const spot of plan.spots)
      for (const p of plan.paths) {
        const near =
          Math.abs(spot.x - p.x) < p.w / 2 + FILL.pathClear - 1e-6 &&
          Math.abs(spot.z - p.z) < p.d / 2 + FILL.pathClear - 1e-6;
        expect(near).toBe(false);
      }
  });

  it('never puts two spots closer than a fraction of a step', () => {
    const min = FILL.step * (1 - 2 * FILL.jitter) - 1e-6;
    for (let i = 0; i < plan.spots.length; i += 1)
      for (let j = i + 1; j < plan.spots.length; j += 1) {
        const a = plan.spots[i]!;
        const b = plan.spots[j]!;
        if (a.islandId !== b.islandId) continue;
        expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThanOrEqual(min * 0.99);
      }
  });

  it('uses right angles for yaw, and unit values for picking and thinning', () => {
    for (const s of plan.spots) {
      expect((s.rot / (Math.PI / 2)) % 1).toBe(0);
      expect(s.pick).toBeGreaterThanOrEqual(0);
      expect(s.pick).toBeLessThan(1);
      expect(s.thin).toBeGreaterThanOrEqual(0);
      expect(s.thin).toBeLessThan(1);
    }
  });

  it('also fills the single-AZ sample, with no spot inside its district', () => {
    const l = layoutOf(single);
    const p = planFill(l);
    expect(p.spots.length).toBeGreaterThan(5);
    for (const s of p.spots)
      for (const d of l.districts)
        expect(Math.abs(s.x - d.x) < d.width / 2 && Math.abs(s.z - d.z) < d.depth / 2).toBe(false);
  });
});

describe('assignFill', () => {
  const plan = planFill(layoutOf(multi));
  const assigned = assignFill(plan.spots, fill);

  it('is deterministic and gives every spot at most one item', () => {
    expect(assignFill(plan.spots, fill)).toEqual(assigned);
    const used = assigned.flatMap((a) => a.spots);
    expect(new Set(used).size).toBe(used.length);
  });

  it('matches items to zones', () => {
    for (const { item, spots } of assigned) {
      if (item.zone === 'edge') expect(spots.every((s) => s.zone === 'edge')).toBe(true);
      if (item.zone === 'open') expect(spots.every((s) => s.zone === 'open')).toBe(true);
    }
  });

  it('thins by density and favours heavier items', () => {
    const open = plan.spots.filter((s) => s.zone === 'open');
    const used = assigned.flatMap((a) => a.spots).filter((s) => s.zone === 'open');
    expect(used.length).toBeLessThanOrEqual(open.length);
    expect(used.length / open.length).toBeGreaterThan(0.35);
    expect(used.length / open.length).toBeLessThan(0.85);
    const count = (file: string) => assigned.find((a) => a.item.file === file)?.spots.length ?? 0;
    expect(count('models/fill-a.glb')).toBeGreaterThan(count('models/fill-b.glb'));
  });

  it('returns nothing when density is zero', () => {
    expect(assignFill(plan.spots, { ...fill, density: { edge: 0, open: 0 } })).toEqual([]);
  });
});
