import type { CloudResource, GraphEdge, InfrastructureGraph } from '@/engine/graph/types';

/** Endpoint on the World map: account-wide satellite, Region pin, or one AZ dot. */
export type MapPlaceKey = 'global' | `region:${string}` | `az:${string}`;
export type MapConnectionLevel = 'world' | 'region';

export interface MapConnection {
  from: MapPlaceKey;
  to: MapPlaceKey;
  level: MapConnectionLevel;
  /** Region containing an AZ-to-AZ / Region-to-AZ link. */
  region?: string;
  count: number;
  kinds: GraphEdge['kind'][];
  /** Resource ids represented by this aggregate, used to light the arc for a selection. */
  resourceIds: string[];
}

export function mapPlaceOf(resource: CloudResource): MapPlaceKey | null {
  const p = resource.placement;
  if (p.scope === 'global') return 'global';
  if (p.az) return `az:${p.az}`;
  if (p.region) return `region:${p.region}`;
  return null;
}

const regionOf = (resource: CloudResource): string | undefined => resource.placement.region;

function worldKey(resource: CloudResource): MapPlaceKey | null {
  if (resource.placement.scope === 'global') return 'global';
  return resource.placement.region ? `region:${resource.placement.region}` : null;
}

interface MutableConnection {
  from: MapPlaceKey;
  to: MapPlaceKey;
  level: MapConnectionLevel;
  region?: string;
  count: number;
  kinds: Set<GraphEdge['kind']>;
  resourceIds: Set<string>;
}

function add(
  map: Map<string, MutableConnection>,
  from: MapPlaceKey,
  to: MapPlaceKey,
  level: MapConnectionLevel,
  kind: GraphEdge['kind'],
  ids: readonly string[],
  region?: string,
) {
  if (from === to) return;
  // Undirected for display: stable order means graph edge direction never changes the visual aggregate.
  const [a, b] = from < to ? [from, to] : [to, from];
  const key = `${level}:${region ?? ''}:${a}>${b}`;
  const hit = map.get(key) ?? {
    from: a,
    to: b,
    level,
    ...(region ? { region } : {}),
    count: 0,
    kinds: new Set<GraphEdge['kind']>(),
    resourceIds: new Set<string>(),
  };
  hit.count += 1;
  hit.kinds.add(kind);
  ids.forEach((id) => hit.resourceIds.add(id));
  map.set(key, hit);
}

/**
 * Aggregates graph edges and shared groups into arcs for the World map.
 * - `world`: Region-to-Region or Global-satellite-to-Region.
 * - `region`: AZ-to-AZ or Region-centre-to-AZ inside one Region.
 * Pure and deterministic; never changes the graph.
 */
export function mapConnections(graph: InfrastructureGraph): MapConnection[] {
  const byId = new Map(graph.resources.map((r) => [r.id, r]));
  const out = new Map<string, MutableConnection>();
  for (const edge of graph.edges) {
    const a = byId.get(edge.from);
    const b = byId.get(edge.to);
    if (!a || !b) continue; // variables are not resources and have no map point
    const aw = worldKey(a);
    const bw = worldKey(b);
    if (aw && bw && aw !== bw) add(out, aw, bw, 'world', edge.kind, [a.id, b.id]);
    const ar = regionOf(a);
    const br = regionOf(b);
    const ap = mapPlaceOf(a);
    const bp = mapPlaceOf(b);
    if (ar && ar === br && ap && bp && ap !== bp) add(out, ap, bp, 'region', edge.kind, [a.id, b.id], ar);
  }
  // Shared security groups, subnets, roles, targets or keys create a visible relationship between their consumers,
  // even when the graph has no direct consumer-to-consumer edge.
  for (const group of graph.groups) {
    const consumers = group.consumers.flatMap((id) => byId.get(id) ?? []);
    for (let i = 0; i < consumers.length; i += 1) {
      for (let j = i + 1; j < consumers.length; j += 1) {
        const a = consumers[i]!;
        const b = consumers[j]!;
        const aw = worldKey(a);
        const bw = worldKey(b);
        if (aw && bw && aw !== bw) add(out, aw, bw, 'world', 'references', [a.id, b.id]);
        const ar = regionOf(a);
        const br = regionOf(b);
        const ap = mapPlaceOf(a);
        const bp = mapPlaceOf(b);
        if (ar && ar === br && ap && bp && ap !== bp)
          add(out, ap, bp, 'region', 'references', [a.id, b.id], ar);
      }
    }
  }
  return [...out.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, c]) => ({
      from: c.from,
      to: c.to,
      level: c.level,
      ...(c.region ? { region: c.region } : {}),
      count: c.count,
      kinds: [...c.kinds].sort(),
      resourceIds: [...c.resourceIds].sort(),
    }));
}
