import { describe, expect, it } from 'vitest';
import multi from '@/samples/multi-region.plan.json';
import singleChanges from '@/samples/single-az-changes.plan.json';
import { computeHighlights, NO_HIGHLIGHTS } from './highlight';
import { importPlan } from './importPlan';

const result = importPlan(JSON.stringify(multi));
if (!result.ok) throw new Error(result.error);
const graph = result.graph;
const ec2 = 'aws_instance.web_east[0]';

describe('computeHighlights', () => {
  it('does nothing without a selection or hover', () => {
    expect(computeHighlights(graph, null, null)).toBe(NO_HIGHLIGHTS);
  });

  it('highlights only the hovered resource when nothing is selected', () => {
    const h = computeHighlights(graph, null, ec2);
    expect([...h.states.entries()]).toEqual([[ec2, 'hover']]);
  });

  it('marks the selection, its direct dependencies, shared peers, and dims the rest', () => {
    const h = computeHighlights(graph, ec2, null);
    expect(h.states.get(ec2)).toBe('primary');
    expect(h.states.get('aws_security_group.web_east')).toBe('dependency');
    // The other two EC2 instances use the same security group, so they are peers.
    expect(h.states.get('aws_instance.web_east[1]')).toBe('peer');
    expect(h.states.get('aws_instance.web_east[2]')).toBe('peer');
    expect(h.states.get('aws_iam_role.app')).toBe('dim');
    expect(h.states.size).toBe(graph.resources.length);
  });

  it('draws one link per direct relationship, with no duplicates and none to itself', () => {
    const h = computeHighlights(graph, ec2, null);
    expect(h.links.length).toBeGreaterThan(0);
    expect(new Set(h.links.map((l) => `${l.from}>${l.to}`)).size).toBe(h.links.length);
    expect(h.links.every((l) => l.from === ec2 && l.to !== ec2)).toBe(true);
    expect(h.links.some((l) => l.kind === 'dependency')).toBe(true);
    expect(h.links.some((l) => l.kind === 'peer')).toBe(true);
    expect(h.links.filter((l) => l.kind === 'peer').length).toBeGreaterThanOrEqual(2);
  });

  it('highlights every resource of a type from the legend and dims the rest', () => {
    const h = computeHighlights(graph, null, null, 'aws_instance');
    expect(h.states.get('aws_instance.web_east[0]')).toBe('type');
    expect(h.states.get('aws_instance.web_east[1]')).toBe('type');
    expect(h.states.get('aws_iam_role.app')).toBe('dim');
    expect(h.links).toEqual([]);
  });

  it('lets a dimmed resource light up on hover but keeps the selection primary', () => {
    expect(computeHighlights(graph, ec2, 'aws_iam_role.app').states.get('aws_iam_role.app')).toBe('hover');
    expect(computeHighlights(graph, ec2, ec2).states.get(ec2)).toBe('primary');
  });

  it('ignores a selection that is not in the graph, and never changes the graph', () => {
    const before = JSON.stringify(graph);
    expect(computeHighlights(graph, 'aws_nope.x', null)).toBe(NO_HIGHLIGHTS);
    computeHighlights(graph, ec2, null);
    expect(JSON.stringify(graph)).toBe(before);
  });
});

describe('computeHighlights with the Changes view', () => {
  const changed = importPlan(JSON.stringify(singleChanges));
  if (!changed.ok) throw new Error(changed.error);
  const g = changed.graph;
  const app0 = 'aws_instance.app[0]';
  const updated = g.resources.filter((r) => r.action === 'update').map((r) => r.id);

  it('is unchanged when the view is off', () => {
    expect(computeHighlights(g, null, null, null, 'off')).toBe(NO_HIGHLIGHTS);
    expect(computeHighlights(g, app0, 'aws_vpc.main', null, 'off')).toEqual(
      computeHighlights(g, app0, 'aws_vpc.main'),
    );
    expect(computeHighlights(g, null, null, 'aws_instance', 'off')).toEqual(
      computeHighlights(g, null, null, 'aws_instance'),
    );
  });

  it('keeps the chosen changes and dims everything else', () => {
    const h = computeHighlights(g, null, null, null, 'update');
    expect(updated).toHaveLength(5);
    for (const id of updated) expect(h.states.get(id)).toBe('none');
    expect(h.states.get('aws_vpc.main')).toBe('dim');
    expect(h.states.get('aws_sns_topic.alerts')).toBe('dim');
    expect(h.states.size).toBe(g.resources.length);
    expect(h.links).toEqual([]);
    expect(computeHighlights(g, null, null, null, 'create').states.get('aws_sns_topic.alerts')).toBe('none');
  });

  it('keeps the selection and its relationships on top of the tints', () => {
    const h = computeHighlights(g, app0, null, null, 'update');
    expect(h.states.get(app0)).toBe('primary');
    expect(h.states.get('aws_security_group.app')).toBe('dependency');
    // The other instance is a peer and is also updated: relationship state wins, the renderer still tints it.
    expect(h.states.get('aws_instance.app[1]')).toBe('peer');
    expect(h.states.get('aws_lambda_function.processor')).not.toBe('dim');
    expect(h.states.get('aws_vpc.main')).toBe('dim');
    expect(h.links).toEqual(computeHighlights(g, app0, null).links);
  });

  it('combines with a type highlight and still lets hover light a dimmed resource', () => {
    const typed = computeHighlights(g, null, null, 'aws_kms_key', 'create');
    expect(typed.states.get('aws_kms_key.data')).toBe('type');
    expect(typed.states.get('aws_sqs_queue.orders_dlq')).toBe('none');
    expect(typed.states.get('aws_vpc.main')).toBe('dim');
    expect(computeHighlights(g, null, 'aws_vpc.main', null, 'all').states.get('aws_vpc.main')).toBe('hover');
  });
});
