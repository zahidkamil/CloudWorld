import { describe, expect, it } from 'vitest';
import { regionLatLon } from '@/engine/geo';

// Pins use the pure geo table; this test guards the integration contract without mounting WebGL.
describe('GlobeScene pin contract', () => {
  it('resolves a position for every Region shown on a globe', () => {
    for (const region of ['us-east-1', 'us-west-2', 'eu-central-1', 'ap-southeast-2']) {
      const point = regionLatLon(region);
      expect(point.known).toBe(true);
      expect(Number.isFinite(point.lat) && Number.isFinite(point.lon)).toBe(true);
    }
  });
});
