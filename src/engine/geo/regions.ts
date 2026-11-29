/**
 * Where AWS Regions are on Earth. Pure data and helpers: no React, no three.js.
 *
 * Coordinates are approximate city locations for the Region's name (AWS does not publish data-centre
 * locations). They are only used to place a pin on the globe, never for anything that affects the graph.
 * Source for the Region list: https://docs.aws.amazon.com/global-infrastructure/latest/regions/aws-regions.html
 * (34 commercial Regions, checked November 2026), plus the GovCloud (US) and China partitions.
 */
export interface LatLon {
  /** Degrees north, -90 to 90. */
  lat: number;
  /** Degrees east, -180 to 180. */
  lon: number;
}

export interface RegionGeo extends LatLon {
  code: string;
  /** Display name, for example `US East (N. Virginia)`. */
  name: string;
  /** City used for the pin. */
  city: string;
}

const r = (code: string, name: string, city: string, lat: number, lon: number): RegionGeo => ({
  code,
  name,
  city,
  lat,
  lon,
});

export const AWS_REGIONS: readonly RegionGeo[] = [
  r('us-east-1', 'US East (N. Virginia)', 'Ashburn', 39.04, -77.49),
  r('us-east-2', 'US East (Ohio)', 'Columbus', 39.96, -83.0),
  r('us-west-1', 'US West (N. California)', 'San Jose', 37.34, -121.89),
  r('us-west-2', 'US West (Oregon)', 'Boardman', 45.84, -119.7),
  r('af-south-1', 'Africa (Cape Town)', 'Cape Town', -33.92, 18.42),
  r('ap-east-1', 'Asia Pacific (Hong Kong)', 'Hong Kong', 22.32, 114.17),
  r('ap-east-2', 'Asia Pacific (Taipei)', 'Taipei', 25.03, 121.56),
  r('ap-south-1', 'Asia Pacific (Mumbai)', 'Mumbai', 19.08, 72.88),
  r('ap-south-2', 'Asia Pacific (Hyderabad)', 'Hyderabad', 17.39, 78.49),
  r('ap-southeast-1', 'Asia Pacific (Singapore)', 'Singapore', 1.35, 103.82),
  r('ap-southeast-2', 'Asia Pacific (Sydney)', 'Sydney', -33.87, 151.21),
  r('ap-southeast-3', 'Asia Pacific (Jakarta)', 'Jakarta', -6.21, 106.85),
  r('ap-southeast-4', 'Asia Pacific (Melbourne)', 'Melbourne', -37.81, 144.96),
  r('ap-southeast-5', 'Asia Pacific (Malaysia)', 'Kuala Lumpur', 3.14, 101.69),
  r('ap-southeast-6', 'Asia Pacific (New Zealand)', 'Auckland', -36.85, 174.76),
  r('ap-southeast-7', 'Asia Pacific (Thailand)', 'Bangkok', 13.76, 100.5),
  r('ap-northeast-1', 'Asia Pacific (Tokyo)', 'Tokyo', 35.68, 139.69),
  r('ap-northeast-2', 'Asia Pacific (Seoul)', 'Seoul', 37.57, 126.98),
  r('ap-northeast-3', 'Asia Pacific (Osaka)', 'Osaka', 34.69, 135.5),
  r('ca-central-1', 'Canada (Central)', 'Montréal', 45.5, -73.57),
  r('ca-west-1', 'Canada West (Calgary)', 'Calgary', 51.05, -114.07),
  r('eu-central-1', 'Europe (Frankfurt)', 'Frankfurt', 50.11, 8.68),
  r('eu-central-2', 'Europe (Zurich)', 'Zurich', 47.38, 8.54),
  r('eu-west-1', 'Europe (Ireland)', 'Dublin', 53.35, -6.26),
  r('eu-west-2', 'Europe (London)', 'London', 51.51, -0.13),
  r('eu-west-3', 'Europe (Paris)', 'Paris', 48.86, 2.35),
  r('eu-south-1', 'Europe (Milan)', 'Milan', 45.46, 9.19),
  r('eu-south-2', 'Europe (Spain)', 'Zaragoza', 41.65, -0.88),
  r('eu-north-1', 'Europe (Stockholm)', 'Stockholm', 59.33, 18.07),
  r('il-central-1', 'Israel (Tel Aviv)', 'Tel Aviv', 32.09, 34.78),
  r('me-south-1', 'Middle East (Bahrain)', 'Manama', 26.23, 50.59),
  r('me-central-1', 'Middle East (UAE)', 'Abu Dhabi', 24.45, 54.38),
  r('mx-central-1', 'Mexico (Central)', 'Querétaro', 20.59, -100.39),
  r('sa-east-1', 'South America (São Paulo)', 'São Paulo', -23.55, -46.63),
  // Other partitions: separate accounts, but plans can still target them.
  r('us-gov-west-1', 'AWS GovCloud (US-West)', 'US West', 45.6, -121.2),
  r('us-gov-east-1', 'AWS GovCloud (US-East)', 'US East', 40.4, -82.9),
  r('cn-north-1', 'China (Beijing)', 'Beijing', 39.9, 116.41),
  r('cn-northwest-1', 'China (Ningxia)', 'Yinchuan', 38.49, 106.23),
];

const BY_CODE = new Map(AWS_REGIONS.map((g) => [g.code, g]));

/**
 * Rough centre of each geography prefix, for Regions this table does not know yet (for example a Region
 * launched after this file was written). A new `eu-*` Region still lands in Europe.
 */
const PREFIX_CENTRES: Record<string, LatLon> = {
  us: { lat: 39.5, lon: -98.4 },
  ca: { lat: 52.0, lon: -95.0 },
  mx: { lat: 22.0, lon: -101.0 },
  sa: { lat: -15.0, lon: -55.0 },
  eu: { lat: 50.0, lon: 10.0 },
  af: { lat: 2.0, lon: 20.0 },
  me: { lat: 25.0, lon: 50.0 },
  il: { lat: 31.5, lon: 34.9 },
  ap: { lat: 15.0, lon: 110.0 },
  cn: { lat: 35.0, lon: 105.0 },
};

/** Where unknown, unprefixed Regions go: the open Pacific, so they never sit on top of a real Region. */
const UNKNOWN_CENTRE: LatLon = { lat: 0, lon: -150 };

/** FNV-1a: a small stable hash so fallback positions never change between visits. */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function isKnownRegion(code: string): boolean {
  return BY_CODE.has(code);
}

/**
 * Latitude and longitude for a Region code. Known Regions use the table; unknown ones go near the centre of
 * their geography prefix, nudged by a stable hash so two unknown Regions do not overlap.
 */
export function regionLatLon(code: string): LatLon & { known: boolean } {
  const known = BY_CODE.get(code);
  if (known) return { lat: known.lat, lon: known.lon, known: true };
  const prefix = code.split('-')[0] ?? '';
  const centre = PREFIX_CENTRES[prefix] ?? UNKNOWN_CENTRE;
  const h = hash(code);
  const dLat = ((h % 1000) / 1000 - 0.5) * 8;
  const dLon = (((h >>> 10) % 1000) / 1000 - 0.5) * 12;
  return { lat: clampLat(centre.lat + dLat), lon: wrapLon(centre.lon + dLon), known: false };
}

/** Display name for a Region code, or the code itself when unknown. */
export function regionDisplayName(code: string): string {
  return BY_CODE.get(code)?.name ?? code;
}

/** Degrees of arc from a Region's pin to its AZ markers on the globe. */
export const AZ_RING_DEGREES = 2.4;

/**
 * Positions the AZs of one Region on a small ring around its pin, in AZ order (a, b, c...), starting north
 * and going clockwise as seen from above. Stable: the same AZ list always gives the same ring.
 */
export function azRing(regionCode: string, azs: readonly string[]): Map<string, LatLon> {
  const centre = regionLatLon(regionCode);
  const sorted = [...new Set(azs)].sort();
  const out = new Map<string, LatLon>();
  const n = sorted.length;
  // Longitude degrees shrink towards the poles; widen them so the ring stays round on the sphere.
  const lonScale = 1 / Math.max(Math.cos((centre.lat * Math.PI) / 180), 0.2);
  sorted.forEach((az, i) => {
    if (n === 1) {
      out.set(az, { lat: clampLat(centre.lat - AZ_RING_DEGREES * 0.6), lon: centre.lon });
      return;
    }
    const angle = (i / n) * Math.PI * 2;
    out.set(az, {
      lat: clampLat(centre.lat + Math.cos(angle) * AZ_RING_DEGREES),
      lon: wrapLon(centre.lon + Math.sin(angle) * AZ_RING_DEGREES * lonScale),
    });
  });
  return out;
}

export function clampLat(lat: number): number {
  return Math.max(-89.9, Math.min(89.9, lat));
}

export function wrapLon(lon: number): number {
  const wrapped = ((((lon + 180) % 360) + 360) % 360) - 180;
  return wrapped === -180 ? 180 : wrapped;
}
