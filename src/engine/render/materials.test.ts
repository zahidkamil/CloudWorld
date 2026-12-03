import { describe, expect, it } from 'vitest';
import { DIM_OPACITY, HIGHLIGHT_COLOR, materialFor } from './materials';

describe('dependency focus materials', () => {
  it('makes unrelated resources recede strongly but keeps depth safe', () => {
    expect(DIM_OPACITY).toBeLessThanOrEqual(0.2);
    const material = materialFor({ color: '#8899aa' }, 'dim');
    expect(material.transparent).toBe(true);
    expect(material.opacity).toBe(DIM_OPACITY);
    expect(material.depthWrite).toBe(false);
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
