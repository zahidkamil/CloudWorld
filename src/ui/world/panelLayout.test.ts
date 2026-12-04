import { describe, expect, it } from 'vitest';
import { insetsFor, MODEL_LEGEND_INSET, SIDE_BY_SIDE_MIN_WIDTH } from './panelLayout';

describe('insetsFor', () => {
  it('frames the scene between the open panels', () => {
    expect(insetsFor({ inspectorWidth: 340 }, 1440)).toEqual({ left: MODEL_LEGEND_INSET, right: 368 });
  });

  it('gives a collapsed panel side back to the scene', () => {
    expect(insetsFor({ inspectorWidth: 340, legendCollapsed: true }, 1440)).toEqual({ left: 0, right: 368 });
    expect(insetsFor({ inspectorWidth: 340, inspectorCollapsed: true }, 1440)).toEqual({
      left: MODEL_LEGEND_INSET,
      right: 0,
    });
  });

  it('ignores panels on narrow screens, where they stack over the scene', () => {
    expect(insetsFor({ inspectorWidth: 340 }, SIDE_BY_SIDE_MIN_WIDTH - 1)).toEqual({ left: 0, right: 0 });
  });
});
