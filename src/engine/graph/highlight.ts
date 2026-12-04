import { matchesChangeFilter, type ChangeFilter } from './changes';
import { relationshipsOf } from './relations';
import type { InfrastructureGraph } from './types';

/**
 * How one resource should look while another is selected or hovered.
 * primary = the selection, dependency = directly connected, peer = shares a security group, subnet,
 * IAM role, target group, KMS key or variable with it, hover = under the pointer, dim = everything else.
 */
export type HighlightState = 'primary' | 'type' | 'dependency' | 'peer' | 'hover' | 'dim' | 'none';

export interface HighlightLink {
  from: string;
  to: string;
  kind: 'dependency' | 'peer';
}

export interface Highlights {
  states: Map<string, HighlightState>;
  /** Lines to draw from the selection to what it depends on or is used by. */
  links: HighlightLink[];
}

export const NO_HIGHLIGHTS: Highlights = { states: new Map(), links: [] };

/**
 * Pure: reads the graph, never changes it. Theme and camera never affect the result.
 * With a change filter, resources it matches are never dimmed (the renderer tints them) and every other resource
 * dims unless the selection, a type highlight or hover already lights it. With the filter off nothing changes.
 */
export function computeHighlights(
  graph: InfrastructureGraph,
  selectedId: string | null,
  hoveredId: string | null,
  selectedType: string | null = null,
  changeFilter: ChangeFilter = 'off',
): Highlights {
  const base = relationHighlights(graph, selectedId, hoveredId, selectedType);
  if (changeFilter === 'off') return base;
  const states = new Map(base.states);
  for (const r of graph.resources) {
    const state = states.get(r.id);
    if (matchesChangeFilter(r, changeFilter)) {
      if (state === undefined || state === 'dim') states.set(r.id, 'none');
    } else if (state === undefined) {
      states.set(r.id, 'dim');
    }
  }
  return { states, links: base.links };
}

function relationHighlights(
  graph: InfrastructureGraph,
  selectedId: string | null,
  hoveredId: string | null,
  selectedType: string | null,
): Highlights {
  const selected = selectedId ? graph.resources.find((r) => r.id === selectedId) : undefined;
  if (!selected) {
    if (selectedType) {
      const states = new Map<string, HighlightState>();
      for (const r of graph.resources) states.set(r.id, r.type === selectedType ? 'type' : 'dim');
      if (hoveredId && states.get(hoveredId) === 'dim') states.set(hoveredId, 'hover');
      return { states, links: [] };
    }
    return hoveredId ? { states: new Map([[hoveredId, 'hover']]), links: [] } : NO_HIGHLIGHTS;
  }
  const rel = relationshipsOf(graph, selected.id);
  const states = new Map<string, HighlightState>();
  for (const r of graph.resources) states.set(r.id, 'dim');
  const links: HighlightLink[] = [];

  for (const peer of rel.peers.flatMap((p) => p.others)) {
    states.set(peer.id, 'peer');
    links.push({ from: selected.id, to: peer.id, kind: 'peer' });
  }
  for (const relation of [...rel.dependsOn, ...rel.usedBy]) {
    states.set(relation.resource.id, 'dependency');
    links.push({ from: selected.id, to: relation.resource.id, kind: 'dependency' });
  }
  states.set(selected.id, 'primary');
  if (hoveredId && hoveredId !== selected.id && states.has(hoveredId)) {
    if (states.get(hoveredId) === 'dim') states.set(hoveredId, 'hover');
  }
  // A direct dependency wins over a shared peer relationship to the same resource.
  const byTarget = new Map<string, HighlightLink>();
  for (const link of links) {
    const previous = byTarget.get(link.to);
    if (!previous || link.kind === 'dependency') byTarget.set(link.to, link);
  }
  return { states, links: [...byTarget.values()] };
}
