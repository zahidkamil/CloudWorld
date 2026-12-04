/** A world id is the folder name under worlds/ and public/worlds/ (kebab-case). */
export type WorldId = string;

export interface WorldCardInfo {
  id: WorldId;
  name: string;
  tagline: string;
  /** Short flavour line shown on the world card. */
  blurb: string;
  accent: string;
  /** Locked worlds are shown as "coming soon" and cannot be entered yet. */
  available: boolean;
}

export const ALL_WORLDS: readonly WorldCardInfo[] = [
  {
    id: 'modern-city',
    name: 'Modern City',
    tagline: 'Palm-lined boulevards, glass towers, and taco trucks downtown',
    blurb: 'Stucco low-rises to crowned supertalls, sized by instance type',
    accent: '#5eead4',
    available: true,
  },
  {
    id: 'haunted-world',
    name: 'Haunted World',
    tagline: 'Vampire manors, iron gates, and ghosts in the fog',
    blurb: "Cottages to Dracula's castle, crypts and cauldrons",
    accent: '#fb923c',
    available: true,
  },
  {
    id: 'aws-icons',
    name: 'AWS Icons',
    tagline: 'The official AWS Architecture Icons, standing up in 3D',
    blurb: 'Every service as its familiar AWS icon tile on a dark plinth',
    accent: '#ff9900',
    available: true,
  },
];

/**
 * Every world. A new world made with the create-world workflow is added here, with a preview at
 * public/worlds/<id>/preview.webp. Worlds with `available: false` are shown as coming soon.
 * (`worlds/aqua-world/` is an unbuilt example description and has no card.)
 */

/** Worlds that can be entered today. */
export const BUILT_IN_WORLDS: readonly WorldCardInfo[] = ALL_WORLDS.filter((w) => w.available);

export const worldById = (id: string): WorldCardInfo | undefined => ALL_WORLDS.find((w) => w.id === id);

export const isPlayableWorld = (id: string): boolean => BUILT_IN_WORLDS.some((w) => w.id === id);
