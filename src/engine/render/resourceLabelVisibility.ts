import type { HighlightState } from '@/engine/graph/highlight';

/**
 * Labels keep one size on screen, so the "show all labels" layer would pile up from far away.
 * It only shows labels whose resource is within this many world units of the camera.
 */
export const NEAR_LABEL_DISTANCE = 34;

/** Hovered, selected and type-highlighted resources are always named, from any distance. */
export function isPriorityLabel(
  state: HighlightState,
  resourceId: string,
  hoveredId: string | null,
): boolean {
  return resourceId === hoveredId || state === 'primary' || state === 'type';
}

/**
 * Resources linked to the selection: direct dependencies and shared peers. These states only exist while a resource
 * is selected, so their labels appear with a selection and disappear when it is cleared.
 */
export function isLinkedLabel(state: HighlightState): boolean {
  return state === 'dependency' || state === 'peer';
}

/**
 * Selected, hovered and linked resources are named even when the all-label layer is off, and so is every resource
 * the Changes view tints (`changed`).
 */
export function shouldShowResourceLabel(
  state: HighlightState,
  resourceId: string,
  hoveredId: string | null,
  showLabels: boolean,
  changed = false,
): boolean {
  return showLabels || changed || isPriorityLabel(state, resourceId, hoveredId) || isLinkedLabel(state);
}

/**
 * Whether a label should be on screen now. Priority and linked labels ignore distance, because a link can reach
 * another Region far from the camera. The all-label layer ignores distance too; ordinary labels do not.
 */
export function isLabelInRange(anyDistance: boolean, distance: number, showLayer = false): boolean {
  return showLayer || anyDistance || distance <= NEAR_LABEL_DISTANCE;
}
