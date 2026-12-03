import { describe, expect, it } from 'vitest';
import multi from '@/samples/multi-region.plan.json';
import { importPlan } from '@/engine/graph/importPlan';
import { mapConnections, mapPlaceOf } from './connections';

const result = importPlan(JSON.stringify(multi));
if (!result.ok) throw new Error(result.error);
const graph = result.graph;

describe('mapConnections', () => {
  it('maps resources to Global, Region or AZ points', () => {
    expect(mapPlaceOf(graph.resources.find((r) => r.id === 'aws_iam_role.app')!)).toBe('global');
    expect(mapPlaceOf(graph.resources.find((r) => r.id === 'aws_instance.web_east[0]')!)).toBe(
      'az:us-east-1a',
    );
    expect(mapPlaceOf(graph.resources.find((r) => r.id === 'aws_lb.east')!)).toBe('region:us-east-1');
  });

  it('is deterministic, unique and has no self-links', () => {
    const links = mapConnections(graph);
    expect(mapConnections(graph)).toEqual(links);
    expect(new Set(links.map((l) => `${l.level}:${l.region ?? ''}:${l.from}>${l.to}`)).size).toBe(
      links.length,
    );
    expect(links.every((l) => l.from !== l.to && l.count > 0)).toBe(true);
  });

  it('aggregates AZ links inside each Region and world links across Regions or to Global', () => {
    const links = mapConnections(graph);
    const az = links.filter((l) => l.level === 'region');
    const world = links.filter((l) => l.level === 'world');
    expect(az.length).toBeGreaterThan(0);
    expect(world.length).toBeGreaterThan(0);
    expect(az.some((l) => l.region === 'us-east-1' && l.from.includes('us-east-1'))).toBe(true);
    expect(world.some((l) => l.from === 'global' || l.to === 'global')).toBe(true);
  });

  it('records every represented resource so a selection can light its arcs', () => {
    const links = mapConnections(graph);
    expect(links.some((l) => l.resourceIds.includes('aws_instance.web_east[0]'))).toBe(true);
    for (const l of links) {
      expect(l.resourceIds).toEqual([...l.resourceIds].sort());
      expect(l.kinds).toEqual([...l.kinds].sort());
    }
  });

  it('never changes the graph', () => {
    const before = JSON.stringify(graph);
    mapConnections(graph);
    expect(JSON.stringify(graph)).toBe(before);
  });
});
