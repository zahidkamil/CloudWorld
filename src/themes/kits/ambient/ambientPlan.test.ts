import { describe, expect, it } from 'vitest';
import type { LayoutDistrict, LayoutLot } from '@/engine/layout/types';
import type { LibraryActor } from '@/themes/library';
import { planAmbientActors, sampleActorRoute } from './ambientPlan';

const districts: LayoutDistrict[] = [
  {
    id: 'az:one',
    islandId: 'region:one',
    kind: 'az',
    name: 'one-a',
    x: 4,
    z: -3,
    width: 9,
    depth: 6.4,
  },
  {
    id: 'az:two',
    islandId: 'region:one',
    kind: 'az',
    name: 'one-b',
    x: 18,
    z: -3,
    width: 6.4,
    depth: 6.4,
  },
];

const actors: LibraryActor[] = [
  {
    file: 'models/actor-person.glb',
    kind: 'walker',
    placement: 'sidewalk',
    perDistrict: 3,
    speed: 0.4,
    scale: 0.35,
    when: 'always',
    motion: 'stride',
    wander: 0.15,
  },
  {
    file: 'models/actor-car.glb',
    kind: 'vehicle',
    placement: 'lane',
    perDistrict: 2,
    speed: 1,
    scale: 0.4,
    when: 'night',
    motion: 'cruise',
    wander: 0.05,
  },
  {
    file: 'models/actor-bird.glb',
    kind: 'flyer',
    placement: 'sky',
    perDistrict: 2,
    speed: 1.2,
    scale: 0.3,
    when: 'day',
    motion: 'glide',
    wander: 0.25,
  },
];

describe('ambient actor planner', () => {
  it('is deterministic and creates the requested number of routes per district', () => {
    const plan = planAmbientActors(districts, actors, 'day');
    expect(planAmbientActors(districts, actors, 'day')).toEqual(plan);
    expect(plan.map((group) => [group.actor.kind, group.routes.length])).toEqual([
      ['walker', 6],
      ['flyer', 4],
    ]);
    expect(new Set(plan.flatMap((group) => group.routes.map((route) => route.key))).size).toBe(10);
  });

  it('respects day and night actor visibility', () => {
    expect(planAmbientActors(districts, actors, 'night').map((group) => group.actor.kind)).toEqual([
      'walker',
      'vehicle',
    ]);
  });

  it('keeps ground actors on their district ring and changes their pose over time', () => {
    const route = planAmbientActors(districts.slice(0, 1), actors.slice(0, 1))[0]!.routes[0]!;
    const start = sampleActorRoute(route, 0);
    const later = sampleActorRoute(route, 5);
    expect(later).not.toEqual(start);
    for (const pose of [start, later, sampleActorRoute(route, 100)]) {
      expect(Math.abs(pose.x - route.centerX)).toBeLessThanOrEqual(route.halfWidth + 0.02);
      expect(Math.abs(pose.z - route.centerZ)).toBeLessThanOrEqual(route.halfDepth + 0.02);
      const onEdge =
        Math.abs(Math.abs(pose.x - route.centerX) - route.halfWidth) < 0.02 ||
        Math.abs(Math.abs(pose.z - route.centerZ) - route.halfDepth) < 0.02;
      expect(onEdge).toBe(true);
    }
  });

  it('circles walkers around deterministic empty lots for graveyard activity', () => {
    const occupiedLots: LayoutLot[] = [];
    const lotActor: LibraryActor = {
      file: 'models/actor-zombie.glb',
      kind: 'walker',
      placement: 'lot',
      perDistrict: 2,
      speed: 0.2,
      scale: 0.4,
      when: 'always',
      motion: 'shamble',
      wander: 0.5,
    };
    const routes = planAmbientActors(districts.slice(0, 1), [lotActor], 'night', occupiedLots)[0]!.routes;
    expect(routes).toHaveLength(2);
    expect(routes.every((route) => route.placement === 'lot')).toBe(true);
    expect(routes.every((route) => route.halfWidth < 0.6 && route.halfDepth < 0.5)).toBe(true);
    expect(planAmbientActors(districts.slice(0, 1), [lotActor], 'night', occupiedLots)[0]!.routes).toEqual(
      routes,
    );
  });

  it('orbits flyers above their district and gives each route a stable static pose', () => {
    const route = planAmbientActors(districts.slice(0, 1), actors.slice(2), 'day')[0]!.routes[0]!;
    const pose = sampleActorRoute(route, 0);
    expect(pose.y).toBeGreaterThan(2.5);
    expect(sampleActorRoute(route, 0)).toEqual(pose);
    expect(sampleActorRoute(route, 3)).not.toEqual(pose);
  });
});
