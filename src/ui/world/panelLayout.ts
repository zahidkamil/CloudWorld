import { create } from 'zustand';

/** Space taken by the side panels, so the 3D scene can be centred in the free area instead of behind them. */
interface PanelLayout {
  inspectorWidth: number;
  setInspectorWidth: (w: number) => void;
}

export const usePanelLayout = create<PanelLayout>((set) => ({
  inspectorWidth: 340,
  setInspectorWidth: (inspectorWidth) => set({ inspectorWidth }),
}));

const GUTTER = 28;
export const MODEL_LEGEND_INSET = 274;
/** Below this width the panels stack over the scene instead of beside it. */
export const SIDE_BY_SIDE_MIN_WIDTH = 901;

export function insetsFor(layout: Pick<PanelLayout, 'inspectorWidth'>, viewportWidth: number) {
  if (viewportWidth < SIDE_BY_SIDE_MIN_WIDTH) return { left: 0, right: 0 };
  return { left: MODEL_LEGEND_INSET, right: layout.inspectorWidth + GUTTER };
}
