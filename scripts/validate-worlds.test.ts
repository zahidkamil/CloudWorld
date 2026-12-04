import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  changeGlowProblems,
  DARK_SCENE_MAX_CHANGE_GLOW,
  DEFAULT_CHANGE_GLOW,
  relativeLuminance,
} from './validate-worlds.mjs';

const load = (id: string) =>
  JSON.parse(readFileSync(join(process.cwd(), 'public', 'worlds', id, 'library.json'), 'utf8'));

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
