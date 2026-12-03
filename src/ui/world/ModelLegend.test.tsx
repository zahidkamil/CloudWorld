import { describe, expect, it } from 'vitest';
import multi from '@/samples/multi-region.plan.json';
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

  it('never includes decorative fill or prop models', () => {
    const files = modelLegendData(result.graph, library).flatMap((c) =>
      c.types.flatMap((t) => t.models.map((m) => m.file)),
    );
    expect(files.some((f) => /models\/(fill|prop)-/.test(f))).toBe(false);
  });
});
