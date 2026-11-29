/**
 * Globe maths. Pure: no React, no three.js. Vectors are plain `{ x, y, z }` with +Y up (north pole), the
 * same convention as three.js, so the renderer can copy them straight into a `Vector3`.
 *
 * `latLonToVector` matches the UV layout of three.js `SphereGeometry`, so an equirectangular texture
 * (longitude -180 at the left edge, latitude +90 at the top) lines up with the pins.
 */
import type { LatLon } from './regions';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

const DEG = Math.PI / 180;

export function latLonToVector({ lat, lon }: LatLon, radius = 1): Vec3 {
  const phi = (lon + 180) * DEG;
  const theta = (90 - lat) * DEG;
  return {
    x: -radius * Math.cos(phi) * Math.sin(theta),
    y: radius * Math.cos(theta),
    z: radius * Math.sin(phi) * Math.sin(theta),
  };
}

export function vectorToLatLon(v: Vec3): LatLon {
  const len = length(v) || 1;
  const lat = 90 - Math.acos(Math.max(-1, Math.min(1, v.y / len))) / DEG;
  let lon = Math.atan2(v.z, -v.x) / DEG - 180;
  if (lon < -180) lon += 360;
  return { lat, lon: lon === -180 ? 180 : lon };
}

export const length = (v: Vec3) => Math.hypot(v.x, v.y, v.z);
export const scale = (v: Vec3, s: number): Vec3 => ({ x: v.x * s, y: v.y * s, z: v.z * s });
export const add = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
export const dot = (a: Vec3, b: Vec3) => a.x * b.x + a.y * b.y + a.z * b.z;
export const cross = (a: Vec3, b: Vec3): Vec3 => ({
  x: a.y * b.z - a.z * b.y,
  y: a.z * b.x - a.x * b.z,
  z: a.x * b.y - a.y * b.x,
});
export function normalize(v: Vec3): Vec3 {
  const len = length(v);
  return len === 0 ? { x: 0, y: 1, z: 0 } : scale(v, 1 / len);
}

/** Angle between two points on the sphere, in radians (0 to PI). */
export function angularDistance(a: LatLon, b: LatLon): number {
  return Math.acos(Math.max(-1, Math.min(1, dot(latLonToVector(a), latLonToVector(b)))));
}

/**
 * Spherical linear interpolation between two directions. Returns a unit vector. For exactly opposite
 * points the path is ambiguous; it goes over the north pole side so the result is still deterministic.
 */
export function slerp(a: Vec3, b: Vec3, t: number): Vec3 {
  const ua = normalize(a);
  const ub = normalize(b);
  const cos = Math.max(-1, Math.min(1, dot(ua, ub)));
  const omega = Math.acos(cos);
  if (omega < 1e-6) return ua;
  if (Math.PI - omega < 1e-6) {
    // Antipodal: pick a stable axis perpendicular to `ua` and rotate around it.
    const helper = Math.abs(ua.y) < 0.99 ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 };
    const axis = normalize(cross(ua, helper));
    const perp = cross(axis, ua);
    const angle = omega * t;
    return normalize(add(scale(ua, Math.cos(angle)), scale(perp, Math.sin(angle))));
  }
  const s = Math.sin(omega);
  return normalize(add(scale(ua, Math.sin((1 - t) * omega) / s), scale(ub, Math.sin(t * omega) / s)));
}

/**
 * Points of an arc between two places, lifted above the surface in the middle (for link arcs). The lift is
 * proportional to the arc length, so short hops stay low and ocean crossings rise high.
 */
export function arcPoints(
  from: LatLon,
  to: LatLon,
  radius: number,
  segments = 32,
  liftFactor = 0.35,
): Vec3[] {
  const a = latLonToVector(from);
  const b = latLonToVector(to);
  const lift = angularDistance(from, to) * radius * liftFactor;
  const points: Vec3[] = [];
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    points.push(scale(slerp(a, b, t), radius + Math.sin(Math.PI * t) * lift));
  }
  return points;
}

export interface CameraPose {
  /** Camera position. */
  position: Vec3;
  /** Point the camera looks at. */
  target: Vec3;
  /** Camera up vector. */
  up: Vec3;
}

/**
 * Camera looking straight down at a place from `altitude` above the surface of a globe of `radius`
 * centred on the origin. Up points north, so the map is never upside down. At the poles, where north is
 * undefined, up falls back to +Z.
 */
export function poseOver(place: LatLon, altitude: number, radius: number): CameraPose {
  const normal = latLonToVector(place);
  const north = { x: 0, y: 1, z: 0 };
  const east = cross(north, normal);
  const up = length(east) < 1e-6 ? { x: 0, y: 0, z: 1 } : normalize(cross(normal, east));
  return {
    position: scale(normal, radius + altitude),
    target: scale(normal, radius),
    up,
  };
}

/** Smooth ease in and out, 0 to 1. */
export function easeInOut(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

export interface FlightPoint {
  /** Direction from the globe centre (unit vector) that the camera is over. */
  over: Vec3;
  /** Height above the surface. */
  altitude: number;
}

/**
 * A camera flight between two places at `t` from 0 to 1. The camera follows the great circle, and climbs
 * in the middle when the places are far apart (so you see the planet turn) before descending again.
 * `cruise` is the extra height per radian of distance travelled.
 */
export function flightAt(
  from: LatLon,
  to: LatLon,
  fromAltitude: number,
  toAltitude: number,
  t: number,
  cruise: number,
): FlightPoint {
  const e = easeInOut(t);
  const over = slerp(latLonToVector(from), latLonToVector(to), e);
  const climb = Math.sin(Math.PI * e) * angularDistance(from, to) * cruise;
  return { over, altitude: fromAltitude + (toAltitude - fromAltitude) * e + climb };
}
