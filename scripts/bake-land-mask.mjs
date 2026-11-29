// Bakes the shared planet land mask: public/globe/land-mask.png.
//
// Usage: node scripts/bake-land-mask.mjs [path/to/ne_110m_land.geojson]
//
// With no argument it downloads Natural Earth 1:110m land (public domain, https://www.naturalearthdata.com/
// via https://github.com/nvkelso/natural-earth-vector). Development-only: the app never fetches this data.
//
// Output: an equirectangular grayscale PNG (longitude -180 at the left edge, latitude +90 at the top),
// white = land, black = ocean, anti-aliased coastlines. That layout matches three.js SphereGeometry UVs
// and `latLonToVector` in src/engine/geo/sphere.ts. Every world shares this shape and colours it with its
// own `globe` palette in a shader, so no world-specific pixels are baked in.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { deflateSync } from 'node:zlib';

export const WIDTH = 2048;
export const HEIGHT = 1024;
const SUPERSAMPLE = 4;
const SOURCE =
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_110m_land.geojson';
const OUT = resolve('public/globe/land-mask.png');

/** Rings of every polygon, as arrays of [lon, lat]. */
export function ringsOf(geojson) {
  const rings = [];
  const add = (geometry) => {
    if (!geometry) return;
    if (geometry.type === 'Polygon') rings.push(...geometry.coordinates);
    else if (geometry.type === 'MultiPolygon') for (const p of geometry.coordinates) rings.push(...p);
    else if (geometry.type === 'GeometryCollection') geometry.geometries.forEach(add);
  };
  for (const f of geojson.features ?? []) add(f.geometry);
  return rings;
}

/**
 * Even-odd scanline fill of all rings into a width x height coverage grid (1 = land). Holes (lakes in the
 * 110m data) are inner rings, so even-odd fills them as water.
 */
export function rasterize(rings, width, height) {
  const grid = new Uint8Array(width * height);
  const toX = (lon) => ((lon + 180) / 360) * width;
  const toY = (lat) => ((90 - lat) / 180) * height;
  const edges = [];
  for (const ring of rings) {
    for (let i = 0; i < ring.length; i += 1) {
      const [lon1, lat1] = ring[i];
      const [lon2, lat2] = ring[(i + 1) % ring.length];
      // Antarctica's ring runs along the antimeridian and the -90 line; that is still a valid edge set.
      if (lat1 === lat2) continue;
      edges.push([toX(lon1), toY(lat1), toX(lon2), toY(lat2)]);
    }
  }
  const crossings = [];
  for (let row = 0; row < height; row += 1) {
    const y = row + 0.5;
    crossings.length = 0;
    for (const [x1, y1, x2, y2] of edges) {
      if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) crossings.push(x1 + ((y - y1) / (y2 - y1)) * (x2 - x1));
    }
    crossings.sort((a, b) => a - b);
    for (let k = 0; k + 1 < crossings.length; k += 2) {
      const from = Math.max(0, Math.ceil(crossings[k] - 0.5));
      const to = Math.min(width - 1, Math.floor(crossings[k + 1] - 0.5));
      for (let col = from; col <= to; col += 1) grid[row * width + col] = 1;
    }
  }
  return grid;
}

/** Box-filters a supersampled coverage grid down to 8-bit grey. */
export function downsample(grid, width, height, factor) {
  const w = width / factor;
  const h = height / factor;
  const out = new Uint8Array(w * h);
  const area = factor * factor;
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      let sum = 0;
      for (let dy = 0; dy < factor; dy += 1)
        for (let dx = 0; dx < factor; dx += 1) sum += grid[(y * factor + dy) * width + x * factor + dx];
      out[y * w + x] = Math.round((sum / area) * 255);
    }
  }
  return out;
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

/** Minimal 8-bit grayscale PNG encoder (no dependency). */
export function encodeGrayPng(pixels, width, height) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8; // bit depth
  header[9] = 0; // grayscale
  const raw = Buffer.alloc((width + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (width + 1)] = 0; // filter: none
    pixels.subarray(y * width, (y + 1) * width).forEach((v, x) => (raw[y * (width + 1) + 1 + x] = v));
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

export function bake(geojson, width = WIDTH, height = HEIGHT, factor = SUPERSAMPLE) {
  const grid = rasterize(ringsOf(geojson), width * factor, height * factor);
  return downsample(grid, width * factor, height * factor, factor);
}

async function main() {
  const arg = process.argv[2];
  const text = arg
    ? readFileSync(arg, 'utf8')
    : await fetch(SOURCE).then((r) => {
        if (!r.ok) throw new Error(`download failed: ${r.status} ${SOURCE}`);
        return r.text();
      });
  const pixels = bake(JSON.parse(text));
  const land = pixels.reduce((n, v) => n + (v > 127 ? 1 : 0), 0) / pixels.length;
  mkdirSync(dirname(OUT), { recursive: true });
  const png = encodeGrayPng(pixels, WIDTH, HEIGHT);
  writeFileSync(OUT, png);
  console.warn(
    `wrote ${OUT} (${WIDTH}x${HEIGHT}, ${(png.length / 1024).toFixed(0)} KB, ${(land * 100).toFixed(1)}% land pixels)`,
  );
}

if (import.meta.url === `file://${process.argv[1]}`) await main();
