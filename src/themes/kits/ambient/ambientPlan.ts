import type { LayoutDistrict, LayoutLot } from '@/engine/layout/types';
import type { LibraryActor, LibraryActorMotion, LibraryActorPlacement } from '@/themes/library';
import { hashString } from '@/themes/variation';
import { freeLots, STREET } from '@/themes/kits/streets/streetPlan';

const TAU = Math.PI * 2;
const ROAD_LINE = STREET.curb + STREET.road / 2;
const WALK_LINE = STREET.curb + STREET.road + STREET.walk / 2;

export interface ActorRoute {
  key: string;
  districtId: string;
  placement: LibraryActorPlacement;
  motion?: LibraryActorMotion;
  wander: number;
  centerX: number;
  centerZ: number;
  halfWidth: number;
  halfDepth: number;
  altitude: number;
  phase: number;
  posePhase: number;
  direction: 1 | -1;
  speed: number;
}

export interface PlannedActorGroup {
  actor: LibraryActor;
  routes: ActorRoute[];
}

export interface ActorRoutePose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  cycle: number;
}

function unit(seed: string): number {
  return hashString(seed) / 0x1_0000_0000;
}

function activeAt(actor: LibraryActor, lightingPreset: 'day' | 'night'): boolean {
  return actor.when === 'always' || actor.when === lightingPreset;
}

function routeInset(placement: LibraryActorPlacement, laneOffset: number): number {
  if (placement === 'lane') return ROAD_LINE + laneOffset;
  if (placement === 'sidewalk') return WALK_LINE + laneOffset * 0.35;
  return Math.max(WALK_LINE, 0.8);
}

function shuffledLots(district: LayoutDistrict, lots: LayoutLot[], seed: string) {
  return freeLots(district, lots)
    .map((point, index) => ({ point, order: hashString(`${seed}:${index}`) }))
    .sort((a, b) => a.order - b.order)
    .map(({ point }) => point);
}

/**
 * Builds deterministic loops for every actor. Ground actors follow district streets or circle empty graveyard lots;
 * flyers and swimmers orbit their district. Seeded phase, direction, speed and safe wander make the world feel
 * unscripted without changing between reloads or changing the infrastructure layout.
 */
export function planAmbientActors(
  districts: LayoutDistrict[],
  actors: LibraryActor[],
  lightingPreset: 'day' | 'night' = 'day',
  lots: LayoutLot[] = [],
): PlannedActorGroup[] {
  return actors
    .filter((actor) => activeAt(actor, lightingPreset))
    .map((actor) => {
      const routes: ActorRoute[] = [];
      for (const district of districts) {
        const lotCenters =
          actor.placement === 'lot' ? shuffledLots(district, lots, `${actor.file}:${district.id}:lots`) : [];
        if (actor.placement === 'lot' && lotCenters.length === 0) continue;

        for (let index = 0; index < actor.perDistrict; index += 1) {
          const seed = `${actor.file}:${actor.placement}:${district.id}:${index}`;
          const side = index % 2 === 0 ? -1 : 1;
          const jitter = (unit(`${seed}:jitter`) - 0.5) * 0.14;
          const laneOffset = actor.placement === 'lane' ? side * STREET.road * 0.18 + jitter : jitter;
          const inset = routeInset(actor.placement, laneOffset);
          const lot = actor.placement === 'lot' ? lotCenters[index % lotCenters.length] : undefined;
          routes.push({
            key: seed,
            districtId: district.id,
            placement: actor.placement,
            motion: actor.motion,
            wander: actor.wander,
            centerX: lot?.x ?? district.x,
            centerZ: lot?.z ?? district.z,
            halfWidth:
              actor.placement === 'lot'
                ? 0.38 + unit(`${seed}:width`) * 0.18
                : Math.max(0.6, district.width / 2 - STREET.padInset - inset),
            halfDepth:
              actor.placement === 'lot'
                ? 0.32 + unit(`${seed}:depth`) * 0.16
                : Math.max(0.6, district.depth / 2 - STREET.padInset - inset),
            altitude:
              actor.placement === 'sky'
                ? 2.8 + unit(`${seed}:altitude`) * 2.4
                : actor.placement === 'water'
                  ? 0.35 + unit(`${seed}:altitude`) * 0.45
                  : 0,
            phase: unit(`${seed}:phase`),
            posePhase: unit(`${seed}:pose`),
            direction: hashString(`${seed}:direction`) % 2 === 0 ? 1 : -1,
            speed: actor.speed * (0.82 + unit(`${seed}:speed`) * 0.36),
          });
        }
      }
      return { actor, routes };
    });
}

function positiveModulo(value: number, divisor: number): number {
  return ((value % divisor) + divisor) % divisor;
}

/** Samples one route at an elapsed time. Models face +Z at yaw 0. */
export function sampleActorRoute(route: ActorRoute, elapsed: number): ActorRoutePose {
  if (route.placement === 'sky' || route.placement === 'water') {
    const meanRadius = Math.max(0.5, (route.halfWidth + route.halfDepth) / 2);
    const angle = route.phase * TAU + (route.direction * elapsed * route.speed) / meanRadius;
    const variation = route.posePhase * TAU;
    const wobbleX = Math.sin(angle * 3 + variation) * route.wander * 0.24;
    const wobbleZ = Math.cos(angle * 4 + variation) * route.wander * 0.24;
    const x = route.centerX + Math.cos(angle) * route.halfWidth + wobbleX;
    const z = route.centerZ + Math.sin(angle) * route.halfDepth + wobbleZ;
    const dx = -Math.sin(angle) * route.halfWidth * route.direction;
    const dz = Math.cos(angle) * route.halfDepth * route.direction;
    return {
      x,
      y: route.altitude + Math.sin(angle * (2 + route.wander) + variation) * (0.12 + route.wander * 0.2),
      z,
      yaw: Math.atan2(dx, dz),
      cycle: angle,
    };
  }

  const width = route.halfWidth * 2;
  const depth = route.halfDepth * 2;
  const perimeter = Math.max(0.1, 2 * (width + depth));
  let distance = positiveModulo(route.phase * perimeter + route.direction * elapsed * route.speed, perimeter);
  let x = route.centerX - route.halfWidth;
  let z = route.centerZ - route.halfDepth;
  let dx = 1;
  let dz = 0;

  if (distance <= width) {
    x += distance;
  } else if ((distance -= width) <= depth) {
    x = route.centerX + route.halfWidth;
    z += distance;
    dx = 0;
    dz = 1;
  } else if ((distance -= depth) <= width) {
    x = route.centerX + route.halfWidth - distance;
    z = route.centerZ + route.halfDepth;
    dx = -1;
    dz = 0;
  } else {
    distance -= width;
    z = route.centerZ + route.halfDepth - distance;
    dx = 0;
    dz = -1;
  }
  dx *= route.direction;
  dz *= route.direction;
  const lateral =
    Math.sin(route.posePhase * TAU + elapsed * route.speed * (2 + route.wander)) *
    route.wander *
    (route.placement === 'lot' ? 0.14 : 0.06);
  x -= dz * lateral;
  z += dx * lateral;
  return {
    x,
    y: 0,
    z,
    yaw: Math.atan2(dx, dz),
    cycle: route.posePhase * TAU + elapsed * route.speed * 7,
  };
}
