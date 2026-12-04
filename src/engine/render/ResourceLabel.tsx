import { Html } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useState } from 'react';
import { Vector3 } from 'three';
import { CHANGE_SYMBOL, CHANGE_VERB, type ChangeKind } from '@/engine/graph/changes';
import type { HighlightState } from '@/engine/graph/highlight';
import { isLabelInRange, isLinkedLabel } from './resourceLabelVisibility';

interface ResourceLabelProps {
  x: number;
  y: number;
  z: number;
  type: string;
  name: string;
  state: HighlightState;
  /** Set while the Changes view tints this resource: the label shows Terraform's symbol (+, ~, -, -/+). */
  change?: ChangeKind;
  visible: boolean;
  /**
   * Hovered, selected or type-highlighted: shown from any distance and drawn above the other labels. When the Labels
   * button shows them, dependency, peer and changed labels are also shown from any distance, one layer below.
   */
  priority: boolean;
  /**
   * The explicit Labels HUD control. It reveals every resource as a compact label layer, or only the resources in
   * focus while one is selected or the Changes view is on (`visible` already reflects that).
   */
  showLayer: boolean;
}

/**
 * DOM nameplate. It keeps the same size on screen from any camera distance (no `distanceFactor`), so a hovered
 * resource is just as readable from far away as up close. No costly 3D text geometry.
 */
export function ResourceLabel({
  x,
  y,
  z,
  type,
  name,
  state,
  change,
  visible,
  priority,
  showLayer,
}: ResourceLabelProps) {
  const camera = useThree((s) => s.camera);
  const position = useMemo(() => new Vector3(x, y, z), [x, y, z]);
  const [inRange, setInRange] = useState(true);
  // Labels of resources linked to the selection stay visible at any distance, below the selected and hovered labels.
  const linked = !priority && isLinkedLabel(state);
  // So do the labels of every resource the Changes view tints, bordered in the change colour.
  const changed = !priority && !linked && Boolean(change);
  useFrame(() => {
    const next = isLabelInRange(
      priority || linked || changed,
      camera.position.distanceTo(position),
      showLayer,
    );
    if (next !== inRange) setInRange(next);
  });
  if (!visible || !inRange) return null;
  const variant = linked
    ? ' resource-label--linked'
    : changed
      ? ` resource-label--changed resource-label--change-${change}`
      : showLayer && !priority
        ? ' resource-label--layer'
        : '';
  return (
    <Html
      position={[x, y, z]}
      center
      zIndexRange={priority ? [12, 9] : linked || changed ? [8, 4] : [3, 0]}
      className={`resource-label resource-label--${state}${variant}`}
      pointerEvents="none"
    >
      {change && (
        <span className={`resource-label__change change-badge change-badge--${change}`}>
          <span aria-hidden="true">{CHANGE_SYMBOL[change]}</span>
          <span className="visually-hidden">{CHANGE_VERB[change]}: </span>
        </span>
      )}
      <span className="resource-label__type">{type}</span>
      <span className="resource-label__name">({name})</span>
    </Html>
  );
}
