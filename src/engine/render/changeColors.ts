import type { ChangeKind } from '@/engine/graph/changes';

/**
 * Tint colours of the Changes view: green for create, bright yellow for update, red for delete and white for replace.
 * They tint the model body; relationship colours stay on rings and lines, so a yellow body never reads as a peer.
 */
export const CHANGE_COLOR: Record<ChangeKind, string> = {
  create: '#22e06b',
  update: '#ffd60a',
  delete: '#ff3b3b',
  replace: '#ffffff',
};

/**
 * How far a tinted model's painted colours move toward the change colour (0 = untouched, 1 = one flat colour).
 * Kept low so the tint reads as a translucent wash and the model's own colours and details show through.
 */
export const CHANGE_TINT_MIX = 0.3;
/**
 * Soft glow in the change colour on surfaces that had none, so a tinted model reads from far away. This is the default
 * for bright scenes; a world sets `changeGlow` in its scene palette, lower for dark scenes (Haunted World uses 0.08).
 */
export const CHANGE_TINT_GLOW = 0.16;
/** Windows and lanterns keep most of their own warm light. */
export const CHANGE_TINT_EMISSIVE_MIX = 0.35;
/** The neon base ring and neon accents (`CW_neon` materials) take the change colour almost fully: the clearest cue. */
export const CHANGE_TINT_NEON_MIX = 0.9;
