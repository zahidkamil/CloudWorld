import { create } from 'zustand';
import { useSelection } from './selection';
import type { InfrastructureGraph } from '@/engine/graph/types';
import { loadSettings, saveSettings, type Settings } from './settings';

/** title = start menu, worlds = world select, settings = defaults, world = playing. */
export type Screen = 'title' | 'worlds' | 'settings' | 'world';
/** The flat diorama shows every Region and AZ together. The World map is a globe that shows where they are on Earth. */
export type WorldView = 'orbit' | 'diorama';

export interface SessionState {
  screen: Screen;
  themeId: string;
  worldView: WorldView;
  /** Lighting preset for Modern City; worlds reuse their models when the light changes. */
  lightingPreset: 'day' | 'night';
  settings: Settings;
  /** Current infrastructure. Replaced only by a confirmed import (R1.5). */
  graph: InfrastructureGraph | null;
  importOpen: boolean;
  setGraph: (graph: InfrastructureGraph) => void;
  openImport: () => void;
  closeImport: () => void;
  goTo: (screen: Exclude<Screen, 'world'>) => void;
  enterWorld: (themeId: string) => void;
  setWorldView: (view: WorldView) => void;
  updateSettings: (patch: Partial<Omit<Settings, 'version'>>) => void;
  setTheme: (themeId: string) => void;
  toggleLighting: () => void;
  returnToMenu: () => void;
}

const initialSettings = loadSettings();

/**
 * Shared DOM/canvas session state. Theme changes must never mutate the graph.
 */
export const useSession = create<SessionState>((set, get) => ({
  screen: 'title',
  themeId: initialSettings.defaultWorld,
  worldView: 'diorama',
  lightingPreset: 'day',
  settings: initialSettings,
  graph: null,
  importOpen: false,
  setGraph: (graph) => {
    useSelection.getState().clear();
    set({ graph, importOpen: false });
  },
  openImport: () => set({ importOpen: true }),
  closeImport: () => set({ importOpen: false }),
  goTo: (screen) => set({ screen }),
  enterWorld: (themeId) => set({ screen: 'world', themeId, worldView: 'diorama' }),
  setWorldView: (worldView) => set({ worldView }),
  updateSettings: (patch) => {
    const settings = { ...get().settings, ...patch };
    saveSettings(settings);
    set({ settings });
  },
  setTheme: (themeId) => set({ themeId, lightingPreset: 'day', worldView: 'diorama' }),
  toggleLighting: () => set((s) => ({ lightingPreset: s.lightingPreset === 'day' ? 'night' : 'day' })),
  returnToMenu: () => set({ screen: 'title' }),
}));
