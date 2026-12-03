import type { LayoutDistrict, LayoutIsland, WorldLayout } from '@/engine/layout/types';
import type { LibraryFill, LibraryFillItem } from '@/themes/library';
import { hashString } from '@/themes/variation';
import type { Strip } from '@/themes/kits/streets/streetPlan';

/**
 * Ambient terrain planner. Pure: the same layout always gives the same fill, and it only reads the layout, so a
 * world can never change the infrastructure. It finds the free ground on every island (the ground that is not inside
 * a district or on a path) and offers it as jittered cells, split into `edge` and `open` zones.
 */
export const FILL = {
  /** Distance between cell centres. Items are scaled to a footprint a little under this. */
  step: 2.4,
  /** How far a cell may wander from its grid point, as a share of the step. */
  jitter: 0.3,
  /** Empty margin kept around every district pad (the street ring already sits inside the pad). */
  districtClear: 0.9,
  /** Empty margin kept around paths. */
  pathClear: 0.85,
  /** Margin from the island border where the slab top ends. */
  borderInset: 1.0,
  /** Cells closer than this to the border are the `edge` zone. */
  edgeWidth: 3.2,
  /** Path thickness in world units when the library does not say. */
  pathWidth: 1.1,
} as const;

export type FillZone = 'edge' | 'open';

export interface FillSpot {
  x: number;
  z: number;
  zone: FillZone;
  /** Yaw in radians, a multiple of 90 degrees so buildings face a street direction. */
  rot: number;
  /** Stable value in [0, 1): used to choose an item. */
  pick: number;
  /** Stable value in [0, 1): used to thin by density. */
  thin: number;
  islandId: string;
}

export interface FillPlan {
  paths: Strip[];
  spots: FillSpot[];
}

interface Rect {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

const rectOf = (x: number, z: number, w: number, d: number, grow = 0): Rect => ({
  x0: x - w / 2 - grow,
  x1: x + w / 2 + grow,
  z0: z - d / 2 - grow,
  z1: z + d / 2 + grow,
});

const inside = (r: Rect, x: number, z: number) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1;

/** Stable unit value for a string, using the FNV hash from the theme helpers. */
function unit(text: string): number {
  return (hashString(text) % 100000) / 100000;
}

/**
 * Paths join the districts of one island in order with L-shaped strips: along X from one centre, then along Z to the
 * next. Strips run under the district pads, so only the stretches across open ground show.
 */
export function pathsForIsland(districts: LayoutDistrict[], width: number): Strip[] {
  const out: Strip[] = [];
  for (let i = 0; i + 1 < districts.length; i += 1) {
    const a = districts[i]!;
    const b = districts[i + 1]!;
    const midX = (a.x + b.x) / 2;
    // Along X at a's row, then along Z at b's column, so the path bends in the gap between the two.
    if (Math.abs(a.x - b.x) > 0.01) out.push({ x: midX, z: a.z, w: Math.abs(a.x - b.x) + width, d: width });
    if (Math.abs(a.z - b.z) > 0.01)
      out.push({ x: b.x, z: (a.z + b.z) / 2, w: width, d: Math.abs(a.z - b.z) + width });
  }
  return out;
}

function spotsForIsland(island: LayoutIsland, districts: LayoutDistrict[], paths: Strip[]): FillSpot[] {
  const area = rectOf(
    island.x,
    island.z,
    island.width - 2 * FILL.borderInset,
    island.depth - 2 * FILL.borderInset,
  );
  const blocked: Rect[] = [
    ...districts.map((d) => rectOf(d.x, d.z, d.width, d.depth, FILL.districtClear)),
    ...paths.map((p) => rectOf(p.x, p.z, p.w, p.d, FILL.pathClear)),
  ];
  const spots: FillSpot[] = [];
  const cols = Math.floor((area.x1 - area.x0) / FILL.step);
  const rows = Math.floor((area.z1 - area.z0) / FILL.step);
  // Centre the grid inside the island so the margins match on both sides.
  const offX = area.x0 + (area.x1 - area.x0 - cols * FILL.step) / 2 + FILL.step / 2;
  const offZ = area.z0 + (area.z1 - area.z0 - rows * FILL.step) / 2 + FILL.step / 2;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const key = `${island.id}:${c}:${r}`;
      const x = offX + c * FILL.step + (unit(`${key}:x`) - 0.5) * 2 * FILL.jitter * FILL.step;
      const z = offZ + r * FILL.step + (unit(`${key}:z`) - 0.5) * 2 * FILL.jitter * FILL.step;
      if (!inside(area, x, z) || blocked.some((b) => inside(b, x, z))) continue;
      const toBorder = Math.min(
        x - (island.x - island.width / 2),
        island.x + island.width / 2 - x,
        z - (island.z - island.depth / 2),
        island.z + island.depth / 2 - z,
      );
      spots.push({
        x,
        z,
        zone: toBorder < FILL.edgeWidth ? 'edge' : 'open',
        rot: Math.floor(unit(`${key}:r`) * 4) * (Math.PI / 2),
        pick: unit(`${key}:p`),
        thin: unit(`${key}:t`),
        islandId: island.id,
      });
    }
  }
  return spots;
}

export function planFill(layout: WorldLayout, pathWidth: number = FILL.pathWidth): FillPlan {
  const paths: Strip[] = [];
  const spots: FillSpot[] = [];
  for (const island of layout.islands) {
    const districts = layout.districts.filter((d) => d.islandId === island.id);
    const islandPaths = pathsForIsland(districts, pathWidth);
    paths.push(...islandPaths);
    spots.push(...spotsForIsland(island, districts, islandPaths));
  }
  return { paths, spots };
}

export interface FillAssignment {
  item: LibraryFillItem;
  spots: FillSpot[];
}

/**
 * Chooses an item for every spot that survives the density thinning. Items match their zone (`any` matches both),
 * and are picked by weight from the spot's stable `pick` value, so the same layout always gives the same scene.
 */
export function assignFill(spots: FillSpot[], fill: LibraryFill): FillAssignment[] {
  const byItem = new Map<LibraryFillItem, FillSpot[]>(fill.items.map((item) => [item, []]));
  for (const spot of spots) {
    if (spot.thin >= fill.density[spot.zone]) continue;
    const eligible = fill.items.filter((item) => item.zone === 'any' || item.zone === spot.zone);
    const total = eligible.reduce((sum, item) => sum + item.weight, 0);
    if (total === 0) continue;
    let ticket = spot.pick * total;
    const chosen = eligible.find((item) => (ticket -= item.weight) < 0) ?? eligible[eligible.length - 1]!;
    byItem.get(chosen)!.push(spot);
  }
  return fill.items.map((item) => ({ item, spots: byItem.get(item)! })).filter((a) => a.spots.length > 0);
}
