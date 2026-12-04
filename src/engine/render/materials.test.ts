import { Color } from 'three';
import { describe, expect, it } from 'vitest';
import { CHANGE_COLOR, CHANGE_TINT_GLOW, CHANGE_TINT_MIX } from './changeColors';
import { DIM_OPACITY, HIGHLIGHT_COLOR, materialFor } from './materials';

describe('dependency focus materials', () => {
  it('makes unrelated resources recede strongly but keeps depth safe', () => {
    expect(DIM_OPACITY).toBeLessThanOrEqual(0.2);
    const material = materialFor({ color: '#8899aa' }, 'dim');
    expect(material.transparent).toBe(true);
    expect(material.opacity).toBe(DIM_OPACITY);
    expect(material.depthWrite).toBe(false);
  });

  it('tints a changed resource toward its change colour, cached apart from the untinted look', () => {
    const plain = materialFor({ color: '#8899aa' }, 'none');
    const tinted = materialFor({ color: '#8899aa' }, 'none', CHANGE_COLOR.update);
    expect(tinted).not.toBe(plain);
    expect(materialFor({ color: '#8899aa' }, 'none', CHANGE_COLOR.update)).toBe(tinted);
    expect(plain.color.getHexString()).toBe('8899aa');
    expect(plain.emissive.getHexString()).toBe('000000');
    // Partly mixed (the model stays readable), opaque, and softly glowing in the change colour.
    const target = new Color(CHANGE_COLOR.update);
    expect(tinted.color.getHexString()).toBe(
      new Color('#8899aa').lerp(target, CHANGE_TINT_MIX).getHexString(),
    );
    expect(tinted.emissive.getHexString()).toBe(target.getHexString());
    expect(tinted.emissiveIntensity).toBe(CHANGE_TINT_GLOW);
    expect(tinted.transparent).toBe(false);
  });

  it('uses distinct colours: green added, yellow modified, red removed, white replaced', () => {
    const colours = new Set(Object.values(CHANGE_COLOR));
    expect(colours.size).toBe(4);
    expect(CHANGE_COLOR.replace).toBe('#ffffff');
    // Bright yellow for updates, distinct from the pale peer and gold selection colours.
    expect(CHANGE_COLOR.update).not.toBe(HIGHLIGHT_COLOR.peer);
    expect(CHANGE_COLOR.update).not.toBe(HIGHLIGHT_COLOR.primary);
  });

  it('keeps the tint light, so the model shows through', () => {
    expect(CHANGE_TINT_MIX).toBeLessThanOrEqual(0.35);
    // The world validator (scripts/validate-worlds.mjs, DEFAULT_CHANGE_GLOW) assumes this default.
    expect(CHANGE_TINT_GLOW).toBe(0.16);
  });

  it('lets each world set a lower tint glow for dark scenes, cached apart', () => {
    const daylight = materialFor({ color: '#8899aa' }, 'none', CHANGE_COLOR.create);
    const night = materialFor({ color: '#8899aa' }, 'none', CHANGE_COLOR.create, 0.08);
    expect(night).not.toBe(daylight);
    expect(daylight.emissiveIntensity).toBe(CHANGE_TINT_GLOW);
    expect(night.emissiveIntensity).toBe(0.08);
    // Without a tint the glow setting changes nothing, so untinted materials stay shared.
    expect(materialFor({ color: '#8899aa' }, 'none', undefined, 0.08)).toBe(
      materialFor({ color: '#8899aa' }, 'none'),
    );
  });

  it('keeps model bodies unwashed while rings and lines carry relationship colours', () => {
    expect(HIGHLIGHT_COLOR.dependency).toBe('#5eead4');
    expect(HIGHLIGHT_COLOR.peer).toBe('#fde68a');
    expect(HIGHLIGHT_COLOR.dependency).not.toBe(HIGHLIGHT_COLOR.peer);
    const dependency = materialFor({ color: '#8899aa' }, 'dependency');
    const peer = materialFor({ color: '#8899aa' }, 'peer');
    expect(dependency.emissive.getHexString()).toBe('000000');
    expect(peer.emissive.getHexString()).toBe('000000');
  });
});
