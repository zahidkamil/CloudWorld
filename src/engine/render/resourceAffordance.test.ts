import { describe, expect, it } from 'vitest';
import { RESOURCE_HOVER_SCALE, resourceHoverScale } from './resourceAffordance';

describe('resourceHoverScale', () => {
  it('enlarges a selectable AWS landmark by 18 percent on hover', () => {
    expect(RESOURCE_HOVER_SCALE).toBe(1.18);
    expect(resourceHoverScale(0.42, true)).toBeCloseTo(0.4956);
    expect(resourceHoverScale(0.42, false)).toBe(0.42);
  });
});
