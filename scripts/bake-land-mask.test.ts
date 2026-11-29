import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { regionLatLon } from '../src/engine/geo/regions';
import { bake, encodeGrayPng, HEIGHT, WIDTH } from './bake-land-mask.mjs';

/** Decodes the 8-bit grayscale, filter-none PNG that `encodeGrayPng` writes. */
function decodeGrayPng(buf: Buffer): { width: number; height: number; pixels: Uint8Array } {
  expect(buf.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  let offset = 8;
  let width = 0;
  let height = 0;
  const idat: Buffer[] = [];
  while (offset < buf.length) {
    const len = buf.readUInt32BE(offset);
    const type = buf.toString('ascii', offset + 4, offset + 8);
    const data = buf.subarray(offset + 8, offset + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      expect([data[8], data[9]]).toEqual([8, 0]);
    }
    if (type === 'IDAT') idat.push(data);
    offset += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat));
  const pixels = new Uint8Array(width * height);
  for (let y = 0; y < height; y += 1) {
    expect(raw[y * (width + 1)]).toBe(0);
    pixels.set(raw.subarray(y * (width + 1) + 1, (y + 1) * (width + 1)), y * width);
  }
  return { width, height, pixels };
}

const square = (lon0: number, lat0: number, lon1: number, lat1: number) => [
  [lon0, lat0],
  [lon1, lat0],
  [lon1, lat1],
  [lon0, lat1],
  [lon0, lat0],
];

describe('land mask baking', () => {
  it('fills polygons, leaves holes as water, and anti-aliases edges', () => {
    const geojson = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Polygon', coordinates: [square(-90, -45, 90, 45), square(-20, -20, 20, 20)] },
        },
      ],
    };
    const px = bake(geojson, 36, 18, 4);
    const at = (lon: number, lat: number) =>
      px[Math.floor(((90 - lat) / 180) * 18) * 36 + Math.floor(((lon + 180) / 360) * 36)];
    expect(at(-60, 30)).toBe(255); // land
    expect(at(0, 0)).toBe(0); // the hole
    expect(at(150, 0)).toBe(0); // ocean
    expect(new Set(px).size).toBeGreaterThan(2); // edge pixels are in between
  });

  it('round-trips through the PNG encoder', () => {
    const pixels = Uint8Array.from({ length: 12 }, (_, i) => i * 20);
    const back = decodeGrayPng(encodeGrayPng(pixels, 4, 3));
    expect(back).toMatchObject({ width: 4, height: 3 });
    expect([...back.pixels]).toEqual([...pixels]);
  });

  it('the committed mask lines up with the Region table: inland Regions sit on land', () => {
    const mask = decodeGrayPng(readFileSync('public/globe/land-mask.png'));
    expect(mask).toMatchObject({ width: WIDTH, height: HEIGHT });
    const sample = (lat: number, lon: number) =>
      mask.pixels[
        Math.min(HEIGHT - 1, Math.floor(((90 - lat) / 180) * HEIGHT)) * WIDTH +
          Math.min(WIDTH - 1, Math.floor(((lon + 180) / 360) * WIDTH))
      ]!;
    for (const code of [
      'us-east-1',
      'us-east-2',
      'us-west-2',
      'ca-west-1',
      'eu-central-1',
      'ap-south-2',
      'sa-east-1',
    ]) {
      const { lat, lon } = regionLatLon(code);
      expect(sample(lat, lon), code).toBeGreaterThan(200);
    }
    expect(sample(0, -150)).toBe(0); // the middle of the Pacific
    expect(sample(30, -40)).toBe(0); // the Atlantic
  });
});
