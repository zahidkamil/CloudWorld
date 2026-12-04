// Validates world instruction-set libraries under worlds/<id>/.
// Usage: node scripts/validate-worlds.mjs [worldsDir] [publicWorldsDir]
// Exit code 1 when any world is invalid. Used by `npm run validate:worlds` and the Kiro hook.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

export const REQUIRED_STRUCTURE = ['structure:region', 'structure:az', 'structure:vpc', 'structure:subnet'];
export const REQUIRED_FAMILIES = [
  'compute',
  'containers',
  'serverless',
  'database',
  'storage',
  'gateway',
  'loadbalancer',
  'edge',
  'messaging',
  'security',
  'monitoring',
  'generic',
].map((f) => `family:${f}`);

const ENTRY = /^- `([^`]+)` \| model: `([^`]+)` \| (planned|built) \| (.+)$/;
const KEBAB_GLB = /^[a-z0-9]+(?:-[a-z0-9]+)*\.glb$/;
// `aws_instance.large`: a size tier picked from instance_type. `prop:food-cart`: decorative street life.
// `fill:palm-grove`: ambient terrain between districts. `actor:pedestrian`: animated decorative life.
const KEY =
  /^(structure:(region|az|vpc|subnet)|family:[a-z]+|aws_[a-z0-9_]+(\.(tiny|small|large|huge))?|(?:prop|fill|actor):[a-z0-9]+(?:-[a-z0-9]+)*)$/;
/** Looks must paint a picture: silhouette, materials, colours, and what it means for the AWS resource. */
const MIN_LOOK = 40;

/** Glow of the Changes view tint when a scene palette sets no `changeGlow` (matches CHANGE_TINT_GLOW in the app). */
export const DEFAULT_CHANGE_GLOW = 0.16;
/** Dark scenes must use at most this much glow, or tinted models turn into glowing silhouettes. */
export const DARK_SCENE_MAX_CHANGE_GLOW = 0.12;
/** A scene whose background is darker than this relative luminance (night skies, deep water) counts as dark. */
export const DARK_BACKGROUND_LUMINANCE = 0.05;

/** WCAG relative luminance of a `#rrggbb` colour, from 0 (black) to 1 (white). */
export function relativeLuminance(hex) {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = channels.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * The Changes view tints changed models and adds a soft glow. Bright scenes keep the default; dark scenes (like
 * Haunted World, or a night preset) must lower `changeGlow` so tinted models keep their own colours.
 */
export function changeGlowProblems(id, library) {
  const problems = [];
  for (const key of ['scene', 'nightScene']) {
    const scene = library?.[key];
    if (!scene || typeof scene.background !== 'string' || !/^#[0-9a-f]{6}$/i.test(scene.background)) continue;
    const glow = typeof scene.changeGlow === 'number' ? scene.changeGlow : DEFAULT_CHANGE_GLOW;
    if (
      relativeLuminance(scene.background) < DARK_BACKGROUND_LUMINANCE &&
      glow > DARK_SCENE_MAX_CHANGE_GLOW
    ) {
      problems.push(
        `${id}: library.json ${key} has a dark background (${scene.background}); set "changeGlow" to about 0.06 to 0.1 ` +
          `so changed models keep their own colours in the Changes view (bright scenes keep the default ${DEFAULT_CHANGE_GLOW})`,
      );
    }
  }
  return problems;
}

const HEX = /^#[0-9a-f]{6}$/i;
/** A built world needs at least this many animated characters, spread over at least this many kinds. */
export const MIN_ACTORS = 3;
export const MIN_ACTOR_KINDS = 2;
const SKY_FEATURES = ['sun', 'moon', 'clouds', 'stars', 'mist'];
const GLOBE_COLOURS = ['space', 'ocean', 'land', 'coast', 'ice', 'atmosphere', 'stars'];

/**
 * A built world is alive and has its own place in the sky and from space: a `sky` (gradient plus at least one of sun, moon,
 * clouds, stars or mist), a `globe` palette, and animated `ambient.actors` backed by `actor:*` entries in resources.md.
 * Without them the renderer would fall back to a bare backdrop, a default planet and an empty street.
 */
export function livingWorldProblems(id, library, entries) {
  const problems = [];

  const sky = library?.sky;
  if (!sky || typeof sky !== 'object') {
    problems.push(
      `${id}: built world needs a "sky" in library.json (top, horizon and bottom colours plus a sun, moon, clouds, stars or mist)`,
    );
  } else {
    for (const key of ['top', 'horizon', 'bottom']) {
      if (typeof sky[key] !== 'string' || !HEX.test(sky[key]))
        problems.push(`${id}: library.json sky.${key} must be a #rrggbb colour`);
    }
    if (!SKY_FEATURES.some((feature) => sky[feature] && typeof sky[feature] === 'object'))
      problems.push(
        `${id}: library.json sky is only a gradient; add at least one of ${SKY_FEATURES.join(', ')} so the sky suits the world`,
      );
  }

  const globe = library?.globe;
  if (!globe || typeof globe !== 'object') {
    problems.push(
      `${id}: built world needs a "globe" palette in library.json (${GLOBE_COLOURS.join(', ')} and spin)`,
    );
  } else {
    for (const key of GLOBE_COLOURS) {
      if (typeof globe[key] !== 'string' || !HEX.test(globe[key]))
        problems.push(`${id}: library.json globe.${key} must be a #rrggbb colour`);
    }
    if (typeof globe.spin !== 'number') problems.push(`${id}: library.json globe.spin must be a number`);
  }

  const actors = Array.isArray(library?.ambient?.actors) ? library.ambient.actors : [];
  if (actors.length < MIN_ACTORS) {
    problems.push(
      `${id}: built world needs ${MIN_ACTORS}+ ambient.actors in library.json (animated characters), found ${actors.length}`,
    );
  } else {
    const kinds = new Set(actors.map((actor) => actor?.kind));
    if (kinds.size < MIN_ACTOR_KINDS)
      problems.push(
        `${id}: ambient.actors use only ${[...kinds].join(', ')}; add a different kind (walker, vehicle, flyer or swimmer)`,
      );
  }
  for (const actor of actors) {
    if (typeof actor?.file !== 'string' || !actor.file.startsWith('models/actor-'))
      problems.push(`${id}: ambient actor file "${actor?.file}" must be models/actor-*.glb`);
  }

  const actorEntries = (entries ?? []).filter((entry) => entry.key.startsWith('actor:'));
  if (actorEntries.length < MIN_ACTORS)
    problems.push(
      `${id}: resources.md needs ${MIN_ACTORS}+ actor:* entries (vivid looks for the characters), found ${actorEntries.length}`,
    );
  return problems;
}

/** Parses the small front-matter subset we use: `key: value` lines and `- item` lists. */
export function parseFrontMatter(text) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  if (!match) return undefined;
  const data = {};
  let listKey;
  for (const line of match[1].split(/\r?\n/)) {
    const item = /^\s+-\s+(.+)$/.exec(line);
    if (item && listKey) {
      data[listKey].push(item[1].trim());
      continue;
    }
    const kv = /^([a-z_]+):\s*(.*)$/.exec(line);
    if (!kv) continue;
    if (kv[2] === '') {
      listKey = kv[1];
      data[listKey] = [];
    } else {
      listKey = undefined;
      data[kv[1]] = kv[2].trim();
    }
  }
  return data;
}

export function parseResources(text) {
  const entries = [];
  const bad = [];
  text.split(/\r?\n/).forEach((line, i) => {
    if (!line.startsWith('- `')) return;
    const m = ENTRY.exec(line);
    if (m) entries.push({ key: m[1], model: m[2], status: m[3], look: m[4], line: i + 1 });
    else bad.push({ line: i + 1, text: line.slice(0, 80) });
  });
  return { entries, bad };
}

export function validateWorld(id, dir, root, publicDir) {
  const errors = [];
  const worldFile = join(dir, 'world.md');
  const resFile = join(dir, 'resources.md');
  if (!existsSync(worldFile)) return [`${id}: missing world.md`];
  if (!existsSync(resFile)) return [`${id}: missing resources.md`];

  const fm = parseFrontMatter(readFileSync(worldFile, 'utf8'));
  if (!fm) return [`${id}: world.md needs front matter`];
  if (fm.id !== id) errors.push(`${id}: front matter id "${fm.id}" must equal the folder name`);
  if (!fm.name) errors.push(`${id}: front matter name is required`);
  if (!['planned', 'in-progress', 'built'].includes(fm.status)) {
    errors.push(`${id}: status must be planned, in-progress, or built`);
  }
  const images = fm.reference_images ?? [];
  // A reference image is optional. Without one, a written style brief is required instead.
  if (images.length === 0 && (fm.brief ?? '').trim().length < 40) {
    errors.push(
      `${id}: add reference_images (files under docs/images/) or a brief: line of 40+ characters describing the look`,
    );
  }
  for (const image of images) {
    if (!image.startsWith('docs/images/'))
      errors.push(`${id}: reference image "${image}" must be under docs/images/`);
    else if (!existsSync(resolve(root, image)))
      errors.push(`${id}: reference image "${image}" does not exist`);
  }
  if (fm.ui_reference && !existsSync(resolve(root, fm.ui_reference))) {
    errors.push(`${id}: ui_reference "${fm.ui_reference}" does not exist`);
  }

  const { entries, bad } = parseResources(readFileSync(resFile, 'utf8'));
  for (const b of bad)
    errors.push(`${id}: resources.md line ${b.line} does not match the entry format: ${b.text}`);

  const keys = new Set();
  for (const e of entries) {
    if (!KEY.test(e.key)) errors.push(`${id}: line ${e.line} unknown key "${e.key}"`);
    if (keys.has(e.key)) errors.push(`${id}: duplicate key "${e.key}"`);
    keys.add(e.key);
    if (!KEBAB_GLB.test(e.model))
      errors.push(`${id}: line ${e.line} model "${e.model}" must be kebab-case .glb`);
    if (e.look.trim().length < MIN_LOOK || /^\.\.\.$/.test(e.look.trim())) {
      errors.push(
        `${id}: line ${e.line} "${e.key}" needs a vivid look description (${MIN_LOOK}+ characters: shape, materials, colours, details)`,
      );
    }
    if (e.status === 'built' && !existsSync(join(publicDir, id, 'models', e.model))) {
      errors.push(`${id}: "${e.key}" is built but public/worlds/${id}/models/${e.model} is missing`);
    }
  }
  for (const required of [...REQUIRED_STRUCTURE, ...REQUIRED_FAMILIES]) {
    if (!keys.has(required)) errors.push(`${id}: missing required entry "${required}"`);
  }
  if (fm.status === 'built') {
    // Built worlds must say which films, games or places inspired them, and tie most looks to that inspiration.
    const worldText = readFileSync(worldFile, 'utf8');
    const section = /## Cinematic and visual inspiration\r?\n([\s\S]*?)(?=\r?\n## |$)/.exec(worldText);
    if (!section || (section[1].match(/^\s*- /gm) ?? []).length < 3) {
      errors.push(
        `${id}: world.md needs a "## Cinematic and visual inspiration" section with 3+ bullet points`,
      );
    }
    const inspired = entries.filter((e) => /Inspired by/.test(e.look)).length;
    if (entries.length > 0 && inspired / entries.length < 0.6) {
      errors.push(
        `${id}: only ${inspired} of ${entries.length} looks say "Inspired by ..."; name the film, game or place behind at least 60% of them`,
      );
    }
    // Built worlds fill their empty ground (ambient terrain): at least three `fill:*` models, both zones covered.
    const fillEntries = entries.filter((e) => e.key.startsWith('fill:'));
    if (fillEntries.length < 3) {
      errors.push(`${id}: built world needs 3+ fill:* entries (ambient terrain that fills the empty ground)`);
    }
    if (entries.some((e) => e.status !== 'built'))
      errors.push(`${id}: world is "built" but entries are still planned`);
    const libraryPath = join(publicDir, id, 'library.json');
    if (!existsSync(libraryPath)) {
      errors.push(`${id}: built world needs public/worlds/${id}/library.json`);
    } else {
      try {
        const library = JSON.parse(readFileSync(libraryPath, 'utf8'));
        if (library.version !== 1) errors.push(`${id}: library.json needs version 1`);
        if (library.id !== id) errors.push(`${id}: library.json id must equal the world id`);
        if (!library.models || typeof library.models !== 'object') {
          errors.push(`${id}: library.json needs a models object`);
        } else {
          const fillFiles = new Set((library.fill?.items ?? []).map((i) => i.file));
          const propFiles = new Set((Array.isArray(library.props) ? library.props : []).map((p) => p.file));
          const actorFiles = new Set(
            (Array.isArray(library.ambient?.actors) ? library.ambient.actors : []).map((actor) => actor.file),
          );
          for (const entry of entries) {
            if (entry.key.startsWith('prop:')) {
              if (!propFiles.has(`models/${entry.model}`))
                errors.push(`${id}: library.json props must include models/${entry.model} for ${entry.key}`);
              continue;
            }
            if (entry.key.startsWith('actor:')) {
              if (!actorFiles.has(`models/${entry.model}`))
                errors.push(
                  `${id}: library.json ambient.actors must include models/${entry.model} for ${entry.key}`,
                );
              continue;
            }
            if (entry.key.startsWith('fill:')) {
              if (!fillFiles.has(`models/${entry.model}`))
                errors.push(
                  `${id}: library.json fill.items must include models/${entry.model} for ${entry.key}`,
                );
              continue;
            }
            const mapped = library.models[entry.key];
            if (!mapped || mapped.file !== `models/${entry.model}`) {
              errors.push(`${id}: library.json must map ${entry.key} to models/${entry.model}`);
            }
          }
        }
        if (library.models && typeof library.models === 'object') {
          const legendFiles = new Set(
            Object.values(library.models)
              .map((m) => m?.file)
              .filter(Boolean),
          );
          for (const file of legendFiles) {
            const name = file.replace(/^models\//, '').replace(/\.glb$/, '.webp');
            if (!existsSync(join(publicDir, id, 'legend', name))) {
              errors.push(`${id}: built resource model ${file} needs legend/${name}`);
            }
          }
        }
        if (
          !library.preview ||
          typeof library.preview !== 'string' ||
          !existsSync(join(publicDir, id, library.preview))
        ) {
          errors.push(`${id}: built world needs a valid preview file named by library.json`);
        }
        errors.push(...changeGlowProblems(id, library));
        errors.push(...livingWorldProblems(id, library, entries));
      } catch {
        errors.push(`${id}: library.json is not valid JSON`);
      }
    }
  }
  return errors;
}

function main() {
  const root = process.cwd();
  const worldsDir = resolve(root, process.argv[2] ?? 'worlds');
  const publicDir = resolve(root, process.argv[3] ?? 'public/worlds');
  if (!existsSync(worldsDir)) {
    console.error('No worlds directory found.');
    process.exit(1);
  }
  const ids = readdirSync(worldsDir).filter(
    (n) => !n.startsWith('_') && statSync(join(worldsDir, n)).isDirectory(),
  );
  let failed = false;
  for (const id of ids) {
    const errors = validateWorld(id, join(worldsDir, id), root, publicDir);
    if (errors.length) {
      failed = true;
      console.error(`FAIL ${id}`);
      for (const e of errors) console.error(`  - ${e}`);
    } else {
      console.warn(`ok   ${id}`);
    }
  }
  if (ids.length === 0) {
    console.error('No worlds found.');
    failed = true;
  }
  process.exit(failed ? 1 : 0);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
