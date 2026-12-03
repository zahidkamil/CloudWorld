/** Selectable AWS landmarks grow by 18% on hover. Decorative props and ambient fill never use this helper. */
export const RESOURCE_HOVER_SCALE = 1.18;

export function resourceHoverScale(baseScale: number, hovered: boolean): number {
  return baseScale * (hovered ? RESOURCE_HOVER_SCALE : 1);
}
