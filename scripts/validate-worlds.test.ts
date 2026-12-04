import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  changeGlowProblems,
  DARK_SCENE_MAX_CHANGE_GLOW,
  DEFAULT_CHANGE_GLOW,
  livingWorldProblems,
  parseResources,
  relativeLuminance,
} from './validate-worlds.mjs';

const load = (id: string) =>
  JSON.parse(readFileSync(join(process.cwd(), 'public', 'worlds', id, 'library.json'), 'utf8'));

const entriesOf = (id: string) =>
  parseResources(readFileSync(join(process.cwd(), 'worlds', id, 'resources.md'), 'utf8')).entries;

describe('Living world data: sky, globe and characters', () => {
  const globe = {
    space: '#000011',
    ocean: '#112233',
    land: '#334455',
    coast: '#ff8800',
    ice: '#ccddee',
    atmosphere: '#445566',
    stars: '#ffffff',
    spin: 0.2,
  };
  const sky = { top: '#102030', horizon: '#304050', bottom: '#506070', moon: { color: '#ffffff' } };
  const actor = (kind: string, name: string) => ({ file: `models/actor-${name}.glb`, kind });
  const actors = [actor('walker', 'a'), actor('walker', 'b'), actor('flyer', 'c')];
  const entries = ['a', 'b', 'c'].map((name, i) => ({
    key: `actor:${name}`,
    model: `actor-${name}.glb`,
    status: 'built',
    look: 'x'.repeat(50),
    line: i + 1,
  }));
  const good = { sky, globe, ambient: { actors } };

  it('accepts a world with a sky, a globe and three characters of two kinds', () => {
    expect(livingWorldProblems('w', good, entries)).toEqual([]);
  });

  it('asks for a sky, and for more than a bare gradient', () => {
    expect(livingWorldProblems('w', { ...good, sky: undefined }, entries)[0]).toMatch(/needs a "sky"/);
    const gradient = { top: sky.top, horizon: sky.horizon, bottom: sky.bottom };
    expect(livingWorldProblems('w', { ...good, sky: gradient }, entries)[0]).toMatch(/only a gradient/);
    expect(livingWorldProblems('w', { ...good, sky: { ...sky, top: 'blue' } }, entries)[0]).toMatch(
      /sky.top/,
    );
  });

  it('asks for every planet colour', () => {
    expect(livingWorldProblems('w', { ...good, globe: undefined }, entries)[0]).toMatch(/needs a "globe"/);
    const { coast: _coast, ...partial } = globe;
    expect(livingWorldProblems('w', { ...good, globe: partial }, entries)[0]).toMatch(/globe.coast/);
  });

  it('asks for three characters of at least two kinds, named actor-*.glb', () => {
    const few = { ...good, ambient: { actors: actors.slice(0, 2) } };
    expect(livingWorldProblems('w', few, entries)[0]).toMatch(/3\+ ambient.actors/);
    const oneKind = {
      ...good,
      ambient: { actors: [actor('walker', 'a'), actor('walker', 'b'), actor('walker', 'c')] },
    };
    expect(livingWorldProblems('w', oneKind, entries)[0]).toMatch(/only walker/);
    const badName = {
      ...good,
      ambient: { actors: [...actors.slice(0, 2), { file: 'models/ghost.glb', kind: 'flyer' }] },
    };
    expect(livingWorldProblems('w', badName, entries)[0]).toMatch(/models\/actor-\*\.glb/);
  });

  it('asks for the matching actor:* entries in resources.md', () => {
    expect(livingWorldProblems('w', good, entries.slice(0, 2))[0]).toMatch(/3\+ actor:\* entries/);
  });

  it('is satisfied by the built worlds', () => {
    for (const id of ['modern-city', 'haunted-world']) {
      expect(livingWorldProblems(id, load(id), entriesOf(id)), id).toEqual([]);
    }
  });
});

describe('Changes view glow per environment', () => {
  it('uses the app default for scenes that set no glow', () => {
    // CHANGE_TINT_GLOW in src/engine/render/changeColors.ts is pinned to the same value in materials.test.ts.
    expect(DEFAULT_CHANGE_GLOW).toBe(0.16);
  });

  it('measures how dark a background is', () => {
    expect(relativeLuminance('#000000')).toBe(0);
    expect(relativeLuminance('#ffffff')).toBeCloseTo(1);
    expect(relativeLuminance('#141a3a')).toBeLessThan(0.05); // Haunted World night sky
    expect(relativeLuminance('#a6d8f5')).toBeGreaterThan(0.5); // Modern City daylight
  });

  it('asks dark scenes, and only dark scenes, to lower the glow', () => {
    const scene = (background: string, changeGlow?: number) => ({ background, changeGlow });
    expect(changeGlowProblems('w', { scene: scene('#a6d8f5') })).toEqual([]);
    expect(changeGlowProblems('w', { scene: scene('#141a3a') })).toHaveLength(1);
    expect(changeGlowProblems('w', { scene: scene('#141a3a', 0.08) })).toEqual([]);
    expect(
      changeGlowProblems('w', { scene: scene('#141a3a', DARK_SCENE_MAX_CHANGE_GLOW + 0.01) }),
    ).toHaveLength(1);
    expect(changeGlowProblems('w', { scene: scene('#a6d8f5'), nightScene: scene('#0a1230') })[0]).toMatch(
      /nightScene has a dark background/,
    );
  });

  it('is satisfied by the built worlds: a lower glow at night and in Haunted World', () => {
    const city = load('modern-city');
    const haunted = load('haunted-world');
    expect(changeGlowProblems('modern-city', city)).toEqual([]);
    expect(changeGlowProblems('haunted-world', haunted)).toEqual([]);
    expect(city.scene.changeGlow ?? DEFAULT_CHANGE_GLOW).toBe(DEFAULT_CHANGE_GLOW);
    expect(city.nightScene.changeGlow).toBeLessThan(DEFAULT_CHANGE_GLOW);
    expect(haunted.scene.changeGlow).toBeLessThan(DEFAULT_CHANGE_GLOW);
  });
});
