import { describe, expect, it } from 'vitest';
import { skyPoints } from './SkyDome';

describe('skyPoints', () => {
  it('is deterministic, stays above the horizon and on the requested sphere', () => {
    const a = skyPoints(20, 50, 42);
    expect(skyPoints(20, 50, 42)).toEqual(a);
    expect(skyPoints(20, 50, 43)).not.toEqual(a);
    expect(a).toHaveLength(20);
    for (const p of a) {
      expect(p.y).toBeGreaterThan(0);
      expect(Math.hypot(p.x, p.y, p.z)).toBeCloseTo(50, 6);
      expect(p.scale).toBeGreaterThanOrEqual(0.65);
      expect(p.scale).toBeLessThanOrEqual(1.35);
    }
  });
});
