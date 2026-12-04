// Builds the "AWS Icons" world from the official AWS Architecture Icons (SVG).
// Usage: node scripts/build-aws-icon-models.mjs [iconPackDir]
//   iconPackDir defaults to third_party/aws-icons (gitignored; unzip the AWS icon package there).
// Each icon becomes a GLB: the unmodified AWS tile and white glyph, extruded, standing on a dark plinth.
// The geometry is built in headless Chromium (three's SVGLoader and GLTFExporter need browser APIs).
// Writes public/worlds/aws-icons/models/*.glb, library.json and worlds/aws-icons/resources.md.
// AWS Architecture Icons are AWS's trademarks and are subject to the AWS Trademark Guidelines.
import { chromium } from '@playwright/test';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';

const root = process.cwd();
const packDir = resolve(root, process.argv[2] ?? 'third_party/aws-icons');
const outDir = join(root, 'public/worlds/aws-icons');
const modelsDir = join(outDir, 'models');
const map = JSON.parse(readFileSync(join(root, 'worlds/aws-icons/icon-map.json'), 'utf8'));

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === '__MACOSX') continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (name.endsWith('.svg')) out.push(full);
  }
  return out;
}
const svgs = walk(packDir);
const byName = new Map();
for (const file of svgs) byName.set(file.split('/').pop(), file);

/** `Arch_Amazon-EC2` -> the 64px service SVG; `group:Region_32` -> the group SVG. */
function resolveIcon(spec) {
  if (spec.startsWith('group:')) {
    const hit = byName.get(`${spec.slice(6)}.svg`);
    if (!hit) throw new Error(`group icon not found: ${spec}`);
    return { file: hit, slug: spec.slice(6).replace(/_\d+$/, ''), title: spec.slice(6).replace(/_\d+$/, '') };
  }
  const hit = svgs.find((f) => f.includes('/64/') && f.endsWith(`/${spec}_64.svg`));
  if (!hit) throw new Error(`service icon not found: ${spec}`);
  return {
    file: hit,
    slug: spec.replace(/^Arch_/, ''),
    title: spec.replace(/^Arch_/, '').replaceAll('-', ' '),
  };
}
const slugOf = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

// Unique icons -> file names; entries -> icon.
const entries = [
  ...Object.entries(map.structure),
  ...Object.entries(map.families),
  ...Object.entries(map.types),
];
const icons = new Map();
for (const [, spec] of entries) {
  if (!icons.has(spec)) {
    const icon = resolveIcon(spec);
    icons.set(spec, { ...icon, glb: `${slugOf(icon.slug)}.glb` });
  }
}

const PAGE = `<!doctype html><html><body><script type="importmap">
{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}
</script><script type="module">
import * as THREE from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const TILE = 3, PLINTH_H = 0.12, TILE_DEPTH = 5, GLYPH_DEPTH = 4;

function flip(g) {
  for (const name of Object.keys(g.attributes)) {
    const a = g.attributes[name], n = a.itemSize;
    for (let t = 0; t < a.count; t += 3) {
      for (let k = 0; k < n; k++) {
        const i1 = (t + 1) * n + k, i2 = (t + 2) * n + k;
        const tmp = a.array[i1]; a.array[i1] = a.array[i2]; a.array[i2] = tmp;
      }
    }
  }
  return g;
}
function clean(g) {
  const out = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(out.attributes)) if (k !== 'position') out.deleteAttribute(k);
  return out;
}
function boxOf(shapes) {
  const b = new THREE.Box2();
  for (const s of shapes) for (const p of s.getPoints(4)) b.expandByPoint(p);
  return b;
}
function toBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

window.buildIcon = async (svgText, curveSegments) => {
  const vb = /viewBox="\\s*[\\d.]+\\s+[\\d.]+\\s+([\\d.]+)\\s+([\\d.]+)\\s*"/.exec(svgText);
  const vbW = Number(vb[1]), vbH = Number(vb[2]);
  const { paths } = new SVGLoader().parse(svgText);
  let tileColor = null;
  const glyphs = [];
  for (const path of paths) {
    const fill = path.userData?.style?.fill;
    if (!fill || fill === 'none') continue;
    const shapes = SVGLoader.createShapes(path);
    if (!shapes.length) continue;
    const box = boxOf(shapes);
    const isBackground = !tileColor && box.max.x - box.min.x >= vbW * 0.95 && box.max.y - box.min.y >= vbH * 0.95;
    if (isBackground) tileColor = path.color.clone();
    else glyphs.push(shapes);
  }
  if (!tileColor) throw new Error('no background tile found');

  const s = TILE / vbW;
  const place = (g, zShift) => {
    g.translate(-vbW / 2, -vbH / 2, zShift);
    g.scale(s, -s, s);
    flip(g);
    return g;
  };
  const tileShape = new THREE.Shape();
  tileShape.moveTo(0, 0); tileShape.lineTo(vbW, 0); tileShape.lineTo(vbW, vbH); tileShape.lineTo(0, vbH); tileShape.closePath();
  const tile = clean(place(new THREE.ExtrudeGeometry(tileShape, { depth: TILE_DEPTH, bevelEnabled: false }), -TILE_DEPTH / 2));
  // Lay the icon flat on the ground: front (+z) faces up, the icon's top points away from the default camera (-z).
  const tileThick = TILE_DEPTH * s;
  tile.rotateX(-Math.PI / 2).translate(0, PLINTH_H + tileThick / 2, 0);

  const front = glyphs.map((shapes) =>
    clean(place(new THREE.ExtrudeGeometry(shapes, { depth: GLYPH_DEPTH, bevelEnabled: false, curveSegments }), TILE_DEPTH / 2)),
  );
  const glyphFront = mergeGeometries(front);
  const glyph = glyphFront;
  glyph.rotateX(-Math.PI / 2).translate(0, PLINTH_H + tileThick / 2, 0);

  const plinth = clean(new THREE.BoxGeometry(TILE + 0.3, PLINTH_H, TILE + 0.3));
  plinth.translate(0, PLINTH_H / 2, 0);

  // Position-only, indexed geometry: the glTF loader then shades it flat, which suits crisp icon tiles and keeps files small.
  const parts = [tile, glyph, plinth].map((g) => mergeVertices(g, 1e-4));
  const tris = parts.reduce((n, g) => n + g.index.count / 3, 0);
  const scene = new THREE.Scene();
  const mk = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; scene.add(m); };
  mk(parts[0], new THREE.MeshStandardMaterial({ name: 'aws-tile', color: tileColor, roughness: 0.55, metalness: 0 }), 'tile');
  mk(parts[1], new THREE.MeshStandardMaterial({ name: 'aws-glyph', color: 0xffffff, roughness: 0.35, metalness: 0 }), 'glyph');
  mk(parts[2], new THREE.MeshStandardMaterial({ name: 'aws-plinth', color: 0x232f3e, roughness: 0.7, metalness: 0.1 }), 'plinth');

  const buffer = await new Promise((resolve, reject) =>
    new GLTFExporter().parse(scene, resolve, reject, { binary: true }),
  );
  return { b64: toBase64(buffer), tris, height: PLINTH_H + tileThick + GLYPH_DEPTH * s, color: '#' + tileColor.getHexString() };
};
window.ready = true;
</script></body></html>`;

const MIME = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json' };
const server = createServer((req, res) => {
  const url = (req.url ?? '/').split('?')[0];
  if (url === '/__gen.html') {
    res.setHeader('content-type', 'text/html');
    res.end(PAGE);
    return;
  }
  const file = join(root, decodeURIComponent(url));
  if (!file.startsWith(join(root, 'node_modules')) || !existsSync(file)) {
    res.statusCode = 404;
    res.end('not found');
    return;
  }
  res.setHeader('content-type', MIME[extname(file)] ?? 'application/octet-stream');
  res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
page.on('pageerror', (e) => process.stderr.write(`page error: ${e.message}\n`));
await page.goto(`http://127.0.0.1:${port}/__gen.html`);
await page.waitForFunction(() => window.ready === true);

mkdirSync(modelsDir, { recursive: true });
const built = new Map();
const MAX_BYTES = 140 * 1024;
for (const [spec, icon] of icons) {
  const svgText = readFileSync(icon.file, 'utf8');
  let result;
  for (const segments of [6, 4, 3, 2, 1]) {
    result = await page.evaluate(([t, c]) => window.buildIcon(t, c), [svgText, segments]);
    const bytes = Buffer.from(result.b64, 'base64');
    if (result.tris <= 3800 && bytes.length <= MAX_BYTES) {
      writeFileSync(join(modelsDir, icon.glb), bytes);
      result.bytes = bytes.length;
      result.segments = segments;
      break;
    }
    result = undefined;
  }
  if (!result) throw new Error(`could not fit ${spec} in the model budget`);
  built.set(spec, result);
  process.stderr.write(
    `ok ${icon.glb} ${result.tris} tris ${(result.bytes / 1024).toFixed(0)} KB (curve ${result.segments})\n`,
  );
}
// Legend thumbnails: the unmodified SVG rendered on the world's ground colour, 160px WebP.
const legendDir = join(outDir, 'legend');
mkdirSync(legendDir, { recursive: true });
for (const [, icon] of icons) {
  const svgText = readFileSync(icon.file, 'utf8');
  const b64 = await page.evaluate(
    (t) =>
      new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          const c = document.createElement('canvas');
          c.width = c.height = 160;
          const g = c.getContext('2d');
          g.fillStyle = '#eef2f7';
          g.fillRect(0, 0, 160, 160);
          g.drawImage(img, 24, 24, 112, 112);
          resolve(c.toDataURL('image/webp', 0.9).split(',')[1]);
        };
        img.onerror = () => reject(new Error('svg render failed'));
        img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(t)));
      }),
    svgText,
  );
  writeFileSync(join(legendDir, icon.glb.replace(/\.glb$/, '.webp')), Buffer.from(b64, 'base64'));
}
await browser.close();
server.close();

// library.json
const SCALE = 0.7;
const modelEntry = (spec, scale = SCALE) => {
  const icon = icons.get(spec);
  const r = built.get(spec);
  return {
    file: `models/${icon.glb}`,
    scale,
    yOffset: 0,
    height: Number((r.height * scale).toFixed(2)),
  };
};
const models = {};
for (const [key, spec] of entries) models[key] = modelEntry(spec);
for (const [tier, scale] of [
  ['tiny', 0.5],
  ['small', 0.6],
  ['large', 0.85],
  ['huge', 1.0],
]) {
  models[`aws_instance.${tier}`] = modelEntry(map.types.aws_instance, scale);
}
const library = {
  version: 1,
  id: 'aws-icons',
  name: 'AWS Icons',
  globe: {
    space: '#0b1220',
    ocean: '#232f3e',
    land: '#ff9900',
    coast: '#ffd08a',
    ice: '#e6edf5',
    atmosphere: '#4f8dff',
    stars: '#ffffff',
    spin: 0.2,
  },
  palette: {
    sky: '#18233d',
    ground: '#3d4b66',
    earth: '#1a2332',
    base: '#2a3547',
    roof: '#232f3e',
    accent: '#ff9900',
    glow: '#ff9900',
  },
  scene: {
    background: '#18233d',
    ground: '#3d4b66',
    earth: '#1a2332',
    base: '#2a3547',
    roof: '#232f3e',
    accent: '#ff9900',
    glow: '#ff9900',
    skyLight: '#a9bfe6',
    groundLight: '#222c3d',
    keyLight: '#fff1d6',
    keyIntensity: 2.4,
    fillIntensity: 1.1,
    decor: 'none',
    fog: 0.6,
    changeGlow: 0.08,
  },
  sky: {
    top: '#101a33',
    horizon: '#2c3d63',
    bottom: '#18233d',
    stars: { color: '#ffffff', count: 300, size: 0.1, opacity: 0.7 },
  },
  lighting: { preset: 'day' },
  camera: { elevation: 40, yaw: 45, minDistance: 7, maxDistance: 140 },
  models,
  preview: 'preview.webp',
};
writeFileSync(join(outDir, 'library.json'), JSON.stringify(library, null, 2) + '\n');

// resources.md
const lines = [
  '# AWS resource looks: AWS Icons',
  'Entry format: ``- `<key>` | model: `<file>.glb` | <status> | <how it looks>``. Generated by `scripts/build-aws-icon-models.mjs`.',
  'Every model is an official AWS Architecture Icon, unmodified, extruded into a standing tile on a dark plinth.',
];
const section = (title, pairs) => {
  lines.push(`## ${title}`);
  for (const [key, spec] of pairs) {
    const icon = icons.get(spec);
    const color = built.get(spec).color;
    lines.push(
      `- \`${key}\` | model: \`${icon.glb}\` | built | Official AWS "${icon.title}" icon, a ${color} tile with the white glyph, extruded into a standing 3D tile on a dark squid-ink plinth.`,
    );
  }
};
section('Structure', Object.entries(map.structure));
section('Families', Object.entries(map.families));
section('Key services', Object.entries(map.types));
writeFileSync(join(root, 'worlds/aws-icons/resources.md'), lines.join('\n') + '\n');
process.stderr.write(`wrote ${icons.size} models, library.json and resources.md\n`);
