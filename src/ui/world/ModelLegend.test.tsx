import { describe, expect, it } from 'vitest';
import multi from '@/samples/multi-region.plan.json';
import singleChanges from '@/samples/single-az-changes.plan.json';
import { importPlan } from '@/engine/graph/importPlan';
import { worldLibrarySchema } from '@/themes/library';
import cityLibrary from '../../../public/worlds/modern-city/library.json';
import { modelLegendData } from './ModelLegend';

const result = importPlan(JSON.stringify(multi));
if (!result.ok) throw new Error(result.error);
const library = worldLibrarySchema.parse(cityLibrary);

describe('modelLegendData', () => {
  it('has one visual row for every Terraform resource type in the graph', () => {
    const data = modelLegendData(result.graph, library);
    const types = data.flatMap((c) => c.types);
    expect(types.length).toBe(new Set(result.graph.resources.map((r) => r.type)).size);
    expect(types.every((t) => t.models.length > 0)).toBe(true);
  });

  it('shows each EC2 size model used by the sample', () => {
    const ec2 = modelLegendData(result.graph, library)
      .flatMap((c) => c.types)
      .find((t) => t.type === 'aws_instance')!;
    expect(ec2.count).toBe(5);
    expect(ec2.models.length).toBeGreaterThanOrEqual(4);
    expect(ec2.models.every((m) => m.thumbnail.endsWith('.webp'))).toBe(true);
  });

  it('counts the changes of each type that the Changes view shows', () => {
    const changed = importPlan(JSON.stringify(singleChanges));
    if (!changed.ok) throw new Error(changed.error);
    const rows = (filter: Parameters<typeof modelLegendData>[2]) =>
      Object.fromEntries(
        modelLegendData(changed.graph, library, filter)
          .flatMap((c) => c.types)
          .map((t) => [t.type, t.changes]),
      );
    expect(Object.values(rows('off')).every((changes) => changes.length === 0)).toBe(true);
    expect(rows('update').aws_instance).toEqual([{ kind: 'update', count: 2 }]);
    expect(rows('update').aws_s3_bucket).toEqual([]);
    const all = rows('all');
    expect(all.aws_s3_bucket).toEqual([{ kind: 'delete', count: 1 }]);
    expect(all.aws_sns_topic).toEqual([{ kind: 'create', count: 1 }]);
    expect(all.aws_sqs_queue).toEqual([
      { kind: 'create', count: 1 },
      { kind: 'update', count: 1 },
    ]);
    expect(all.aws_dynamodb_table).toEqual([{ kind: 'replace', count: 1 }]);
  });

  it('never includes decorative fill or prop models', () => {
    const files = modelLegendData(result.graph, library).flatMap((c) =>
      c.types.flatMap((t) => t.models.map((m) => m.file)),
    );
    expect(files.some((f) => /models\/(fill|prop)-/.test(f))).toBe(false);
  });
});
