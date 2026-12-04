import { Html } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useState } from 'react';
import { Vector3 } from 'three';
import type { HighlightState } from '@/engine/graph/highlight';
import { isLabelInRange, isLinkedLabel } from './resourceLabelVisibility';

interface ResourceLabelProps {
  x: number;
  y: number;
  z: number;
  type: string;
  name: string;
  state: HighlightState;
  visible: boolean;
  /**
   * Hovered, selected or type-highlighted: shown from any distance and drawn above the other labels. Dependency and
   * peer labels are also shown from any distance, one layer below.
   */
  priority: boolean;
  /** The explicit Labels HUD control. It reveals every resource as a compact label layer. */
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
  visible,
  priority,
  showLayer,
}: ResourceLabelProps) {
  const camera = useThree((s) => s.camera);
  const position = useMemo(() => new Vector3(x, y, z), [x, y, z]);
  const [inRange, setInRange] = useState(true);
  // Labels of resources linked to the selection stay visible at any distance, below the selected and hovered labels.
  const linked = !priority && isLinkedLabel(state);
  useFrame(() => {
    const next = isLabelInRange(priority || linked, camera.position.distanceTo(position), showLayer);
    if (next !== inRange) setInRange(next);
  });
  if (!visible || !inRange) return null;
  const variant = linked ? ' resource-label--linked' : showLayer && !priority ? ' resource-label--layer' : '';
  return (
    <Html
      position={[x, y, z]}
      center
      zIndexRange={priority ? [12, 9] : linked ? [8, 4] : [3, 0]}
      className={`resource-label resource-label--${state}${variant}`}
      pointerEvents="none"
    >
      <span className="resource-label__type">{type}</span>
      <span className="resource-label__name">({name})</span>
    </Html>
  );
}
