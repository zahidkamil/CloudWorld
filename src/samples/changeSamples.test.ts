import { describe, expect, it } from 'vitest';
import { countChanges } from '@/engine/graph/changes';
import { importPlan } from '@/engine/graph/importPlan';
import type { InfrastructureGraph } from '@/engine/graph/types';
import { BUNDLED_SAMPLES } from './index';
import multiChanges from './multi-region-changes.plan.json';
import singleChanges from './single-az-changes.plan.json';

type Rec = Record<string, unknown>;
type Change = { actions: string[]; after: unknown; replace_paths?: unknown };
type ResourceChangeJson = { address: string; change: Change; action_reason?: string };

function graphOf(plan: unknown): InfrastructureGraph {
  const result = importPlan(JSON.stringify(plan));
  if (!result.ok) throw new Error(result.error);
  return result.graph;
}

function valueAddresses(module: Rec | undefined, out: string[] = []): string[] {
  for (const r of (module?.resources as { address: string }[] | undefined) ?? []) out.push(r.address);
  for (const child of (module?.child_modules as Rec[] | undefined) ?? []) valueAddresses(child, out);
  return out;
}

const SAMPLES = [
  { name: 'single-az-changes', plan: singleChanges as unknown as Rec, counts: [2, 5, 1, 1], resources: 23 },
  { name: 'multi-region-changes', plan: multiChanges as unknown as Rec, counts: [3, 5, 2, 1], resources: 63 },
];

describe.each(SAMPLES)('$name sample', ({ plan, counts, resources }) => {
  const changes = plan.resource_changes as ResourceChangeJson[];
  const graph = graphOf(plan);

  it('has Terraform create, update, delete and replace actions', () => {
    const [create, update, del, replace] = counts;
    expect(countChanges(graph.resources)).toEqual({
      create,
      update,
      delete: del,
      replace,
      total: create! + update! + del! + replace!,
    });
    expect(graph.resources).toHaveLength(resources);
    expect(graph.warnings).toEqual([]);
  });

  it('follows the documented plan format', () => {
    for (const rc of changes.filter((c) => c.change.actions.join() === 'delete,create')) {
      expect(rc.change.replace_paths).toEqual(expect.any(Array));
      expect(rc.action_reason).toBe('replace_because_cannot_update');
    }
    for (const rc of changes.filter((c) => c.change.actions.join() === 'delete')) {
      expect(rc.change.after).toBeNull();
      expect(rc.action_reason).toMatch(/^delete_because_/);
    }
    // Every new resource has a configuration block, so its relationships appear.
    const config = (plan.configuration as { root_module: { resources: { address: string }[] } }).root_module;
    const configured = new Set(config.resources.map((r) => r.address));
    for (const rc of changes.filter((c) => c.change.actions.join() === 'create')) {
      expect(configured.has(rc.address.replace(/\[[^\]]*\]$/, ''))).toBe(true);
    }
    // planned_values leaves out what will be destroyed; prior_state leaves out what does not exist yet.
    const planned = new Set(valueAddresses((plan.planned_values as Rec).root_module as Rec));
    const prior = new Set(valueAddresses(((plan.prior_state as Rec).values as Rec).root_module as Rec));
    for (const rc of changes) {
      const kind = rc.change.actions.join();
      expect(planned.has(rc.address)).toBe(kind !== 'delete');
      expect(prior.has(rc.address)).toBe(kind !== 'create');
    }
  });

  it('keeps every sensitive variable value out of the graph', () => {
    const variables = (plan.variables ?? {}) as Record<string, { value: unknown }>;
    const declared = ((plan.configuration as Rec).root_module as Rec).variables as
      Record<string, { sensitive?: boolean }> | undefined;
    const secrets = Object.entries(variables)
      .filter(([name]) => declared?.[name]?.sensitive)
      .map(([, v]) => String(v.value));
    const json = JSON.stringify(graph);
    for (const secret of secrets) expect(json).not.toContain(secret);
  });
});

describe('single-az-changes details', () => {
  const graph = graphOf(singleChanges);
  const field = (id: string, path: string) =>
    graph.resources.find((r) => r.id === id)?.change?.fields.find((f) => f.path === path);

  it('shows the new instance type and the hidden API key', () => {
    expect(field('aws_instance.app[0]', 'instance_type')).toEqual({
      path: 'instance_type',
      before: 't3.micro',
      after: 't3.small',
    });
    expect(field('aws_lambda_function.processor', 'environment[0].variables.API_KEY')).toMatchObject({
      hidden: 'sensitive',
      after: '(sensitive value)',
    });
    expect(field('aws_sqs_queue.orders', 'redrive_policy')).toMatchObject({ unknown: true });
  });

  it('replaces the table because its name changed', () => {
    const table = graph.resources.find((r) => r.id === 'aws_dynamodb_table.orders')!;
    expect(table.action).toBe('replace');
    expect(table.change?.replaceOrder).toBe('delete-first');
    expect(table.change?.fields[0]).toMatchObject({ path: 'name', forcesReplacement: true });
  });

  it('is offered as a bundled sample', () => {
    expect(BUNDLED_SAMPLES.map((s) => s.id)).toEqual(
      expect.arrayContaining(['single-az-changes', 'multi-region-changes']),
    );
  });
});

describe('multi-region-changes details', () => {
  const graph = graphOf(multiChanges);
  const byId = (id: string) => graph.resources.find((r) => r.id === id)!;

  it('changes both Regions', () => {
    const regions = (kind: string) =>
      new Set(graph.resources.filter((r) => r.action === kind).map((r) => r.placement.region));
    expect(regions('create')).toEqual(new Set(['us-east-1', 'us-west-2']));
    expect(regions('update')).toEqual(new Set(['us-east-1', 'us-west-2']));
    expect(byId('aws_sqs_queue.jobs').placement.region).toBe('us-west-2');
  });

  it('replaces web-west-1 because of its new AMI, and closes public SSH', () => {
    const web = byId('aws_instance.web_west[1]');
    expect(web.action).toBe('replace');
    expect(web.change?.fields[0]).toMatchObject({ path: 'ami', forcesReplacement: true });
    const sg = byId('aws_security_group.web_east');
    expect(sg.change?.fields.find((f) => f.path.endsWith('from_port'))).toMatchObject({
      before: '22',
    });
    expect(sg.exposure?.openIngress.map((r) => r.fromPort)).toEqual([443]);
  });

  it('links the new alarm to the database and the topic', () => {
    const targets = graph.edges
      .filter((e) => e.from === 'aws_cloudwatch_metric_alarm.db_cpu')
      .map((e) => e.to);
    expect(targets).toEqual(expect.arrayContaining(['aws_db_instance.east', 'aws_sns_topic.alerts']));
  });
});
