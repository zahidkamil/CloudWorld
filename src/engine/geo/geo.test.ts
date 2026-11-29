import { SphereGeometry } from 'three';
import { describe, expect, it } from 'vitest';
import multi from '@/samples/multi-region.plan.json';
import single from '@/samples/single-az.plan.json';
import { importPlan } from '@/engine/graph/importPlan';
import {
  angularDistance,
  arcPoints,
  AWS_REGIONS,
  AZ_RING_DEGREES,
  azRing,
  flightAt,
  isKnownRegion,
  latLonToVector,
  length,
  poseOver,
  regionDisplayName,
  regionLatLon,
  slerp,
  vectorToLatLon,
  wrapLon,
} from './index';

const close = (a: number, b: number, eps = 1e-6) => expect(Math.abs(a - b)).toBeLessThan(eps);

describe('AWS Region table', () => {
  it('has the 34 commercial Regions from the AWS docs, plus GovCloud and China, with no duplicates', () => {
    const codes = AWS_REGIONS.map((r) => r.code);
    expect(new Set(codes).size).toBe(codes.length);
    expect(codes.filter((c) => !c.startsWith('us-gov-') && !c.startsWith('cn-'))).toHaveLength(34);
    for (const r of AWS_REGIONS) {
      expect(r.code).toMatch(/^[a-z]{2}(?:-[a-z]+)+-\d+$/);
      expect(Math.abs(r.lat)).toBeLessThanOrEqual(90);
      expect(Math.abs(r.lon)).toBeLessThanOrEqual(180);
    }
  });

  it('puts Regions on the right continent', () => {
    expect(regionLatLon('us-east-1')).toMatchObject({ known: true });
    expect(regionLatLon('us-east-1').lon).toBeLessThan(-60); // the Americas are west
    expect(regionLatLon('eu-west-1').lon).toBeGreaterThan(-15);
    expect(regionLatLon('eu-west-1').lon).toBeLessThan(30);
    expect(regionLatLon('ap-southeast-2').lat).toBeLessThan(0); // Sydney is south
    expect(regionLatLon('sa-east-1').lat).toBeLessThan(0);
    expect(regionDisplayName('us-west-2')).toBe('US West (Oregon)');
  });

  it('resolves every Region in both bundled samples', () => {
    for (const plan of [multi, single]) {
      const result = importPlan(JSON.stringify(plan));
      if (!result.ok) throw new Error('sample failed to import');
      for (const region of result.graph.regions) expect(isKnownRegion(region.name)).toBe(true);
    }
  });

  it('places unknown Regions near their geography, stably and apart from each other', () => {
    const a = regionLatLon('eu-east-9');
    expect(a.known).toBe(false);
    expect(a).toEqual(regionLatLon('eu-east-9'));
    expect(angularDistance(a, regionLatLon('eu-central-1'))).toBeLessThan((15 * Math.PI) / 180);
    expect(regionLatLon('eu-east-9')).not.toEqual(regionLatLon('eu-east-8'));
    const nowhere = regionLatLon('zz-nowhere-1');
    expect(nowhere.known).toBe(false);
    expect(Number.isFinite(nowhere.lat) && Number.isFinite(nowhere.lon)).toBe(true);
    expect(regionDisplayName('zz-nowhere-1')).toBe('zz-nowhere-1');
  });
});

describe('AZ ring', () => {
  it('places each AZ the same distance from its Region pin, in a stable order', () => {
    const ring = azRing('us-east-1', ['us-east-1c', 'us-east-1a', 'us-east-1b', 'us-east-1a']);
    expect([...ring.keys()]).toEqual(['us-east-1a', 'us-east-1b', 'us-east-1c']);
    const centre = regionLatLon('us-east-1');
    const distances = [...ring.values()].map((p) => (angularDistance(p, centre) * 180) / Math.PI);
    for (const d of distances) close(d, AZ_RING_DEGREES, 0.25);
    expect(ring).toEqual(azRing('us-east-1', ['us-east-1b', 'us-east-1c', 'us-east-1a']));
    // The first AZ sits north of the pin.
    expect(ring.get('us-east-1a')!.lat).toBeGreaterThan(centre.lat);
  });

  it('keeps AZs apart and handles a single AZ', () => {
    const ring = [...azRing('us-west-2', ['us-west-2a', 'us-west-2b', 'us-west-2c']).values()];
    for (let i = 0; i < ring.length; i += 1)
      for (let j = i + 1; j < ring.length; j += 1)
        expect(angularDistance(ring[i]!, ring[j]!)).toBeGreaterThan((2 * Math.PI) / 180);
    const one = azRing('us-east-1', ['us-east-1a']);
    expect(one.size).toBe(1);
    expect(angularDistance(one.get('us-east-1a')!, regionLatLon('us-east-1'))).toBeGreaterThan(0);
  });
});

describe('sphere maths', () => {
  it('matches the UV layout of three.js SphereGeometry, so textures line up with pins', () => {
    const geometry = new SphereGeometry(1, 16, 8);
    const pos = geometry.getAttribute('position');
    const uv = geometry.getAttribute('uv');
    // Skip the poles, where longitude is undefined.
    for (let i = 0; i < pos.count; i += 1) {
      const u = uv.getX(i);
      const v = uv.getY(i);
      if (v <= 0.001 || v >= 0.999) continue;
      const expected = latLonToVector({ lat: v * 180 - 90, lon: u * 360 - 180 });
      close(expected.x, pos.getX(i), 1e-5);
      close(expected.y, pos.getY(i), 1e-5);
      close(expected.z, pos.getZ(i), 1e-5);
    }
    geometry.dispose();
  });

  it('round-trips latitude and longitude', () => {
    for (const p of [
      { lat: 0, lon: 0 },
      { lat: 39.04, lon: -77.49 },
      { lat: -33.87, lon: 151.21 },
      { lat: 60, lon: 179.5 },
    ]) {
      const back = vectorToLatLon(latLonToVector(p, 3));
      close(back.lat, p.lat, 1e-9);
      close(wrapLon(back.lon - p.lon), 0, 1e-9);
    }
    close(length(latLonToVector({ lat: 12, lon: 34 }, 5)), 5);
    expect(wrapLon(190)).toBeCloseTo(-170);
    expect(wrapLon(-180)).toBe(180);
  });

  it('slerps along the great circle and handles opposite points', () => {
    const a = latLonToVector({ lat: 0, lon: 0 });
    const b = latLonToVector({ lat: 0, lon: 90 });
    const mid = vectorToLatLon(slerp(a, b, 0.5));
    close(mid.lat, 0, 1e-9);
    close(mid.lon, 45, 1e-9);
    close(length(slerp(a, b, 0.3)), 1);
    const opposite = slerp(a, latLonToVector({ lat: 0, lon: 180 }), 0.5);
    close(length(opposite), 1);
    expect(slerp(a, latLonToVector({ lat: 0, lon: 180 }), 0.5)).toEqual(opposite);
  });

  it('lifts link arcs above the surface, higher for longer hops', () => {
    const east = regionLatLon('us-east-1');
    const west = regionLatLon('us-west-2');
    const sydney = regionLatLon('ap-southeast-2');
    const short = arcPoints(east, west, 10, 24);
    const long = arcPoints(east, sydney, 10, 24);
    expect(short).toHaveLength(25);
    close(length(short[0]!), 10, 1e-9);
    close(length(short.at(-1)!), 10, 1e-9);
    expect(length(short[12]!)).toBeGreaterThan(10);
    expect(length(long[12]!) - 10).toBeGreaterThan(length(short[12]!) - 10);
  });

  it('points the camera straight down with north up', () => {
    const pose = poseOver({ lat: 40, lon: -77 }, 2, 10);
    close(length(pose.position), 12);
    close(length(pose.target), 10);
    close(length(pose.up), 1);
    // Up is perpendicular to the view direction and leans towards the north pole.
    const view = latLonToVector({ lat: 40, lon: -77 });
    close(pose.up.x * view.x + pose.up.y * view.y + pose.up.z * view.z, 0, 1e-9);
    expect(pose.up.y).toBeGreaterThan(0);
    const pole = poseOver({ lat: 90, lon: 0 }, 2, 10);
    expect(pole.up).toEqual({ x: 0, y: 0, z: 1 });
  });

  it('flies between places: starts and ends at the right height, climbs for long trips', () => {
    const a = regionLatLon('us-east-1');
    const b = regionLatLon('eu-west-1');
    const start = flightAt(a, b, 1, 2, 0, 5);
    const end = flightAt(a, b, 1, 2, 1, 5);
    close(start.altitude, 1);
    close(end.altitude, 2);
    close(vectorToLatLon(end.over).lat, b.lat, 1e-6);
    expect(flightAt(a, b, 1, 1, 0.5, 5).altitude).toBeGreaterThan(1);
    // Monotonic progress: each step moves closer to the destination.
    let previous = Infinity;
    for (let t = 0; t <= 1.0001; t += 0.1) {
      const d = angularDistance(vectorToLatLon(flightAt(a, b, 1, 1, t, 5).over), b);
      expect(d).toBeLessThanOrEqual(previous + 1e-9);
      previous = d;
    }
  });
});
