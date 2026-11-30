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

/** Selected and hovered resources are named even when the all-label layer is off. */
export function shouldShowResourceLabel(
  state: HighlightState,
  resourceId: string,
  hoveredId: string | null,
  showLabels: boolean,
): boolean {
  return showLabels || isPriorityLabel(state, resourceId, hoveredId);
}

/** Whether a label should be on screen now. Priority labels ignore distance; the all-label layer does not. */
export function isLabelInRange(priority: boolean, distance: number, showLayer = false): boolean {
  // The explicit Labels control always reveals the layer. Ordinary labels remain decluttered by distance.
  return showLayer || priority || distance <= NEAR_LABEL_DISTANCE;
}
