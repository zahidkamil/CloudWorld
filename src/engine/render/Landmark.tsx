import { useMemo, useRef, type ReactElement } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { MathUtils, type Group } from 'three';
import type { HighlightState } from '@/engine/graph/highlight';
import { resourceHoverScale } from './resourceAffordance';
import { landmarkGeometry } from './landmarkGeometry';
import type { LandmarkKind } from './landmarkKind';
import { materialFor } from './materials';

export interface LandmarkLook {
  body: string;
  trim: string;
  glow: string;
}

interface LandmarkProps {
  id: string;
  kind: LandmarkKind;
  x: number;
  y: number;
  z: number;
  look: LandmarkLook;
  state: HighlightState;
  /** Changes view colour for a changed resource. */
  tint?: string;
  /** Glow of the tint, from the world's scene palette (`changeGlow`). */
  tintGlow?: number;
  hovered: boolean;
  reducedMotion: boolean;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
}

/** Ignore a click that was really the end of a camera drag. */
const MAX_CLICK_DRAG = 4;

export function Landmark({
  id,
  kind,
  x,
  y,
  z,
  look,
  state,
  tint,
  tintGlow,
  hovered,
  reducedMotion,
  onSelect,
  onHover,
}: LandmarkProps): ReactElement {
  const geometry = landmarkGeometry(kind);
  const materials = useMemo(
    () => ({
      body: materialFor({ color: look.body, roughness: 0.78 }, state, tint, tintGlow),
      trim: materialFor({ color: look.trim, roughness: 0.6 }, state, tint, tintGlow),
      glow: materialFor(
        { color: look.glow, emissive: look.glow, glow: 1.1, roughness: 0.4 },
        state,
        tint,
        tintGlow,
      ),
    }),
    [look.body, look.trim, look.glow, state, tint, tintGlow],
  );
  const dim = state === 'dim';
  const group = useRef<Group>(null);
  useFrame((_, delta) => {
    const next = resourceHoverScale(1, hovered);
    if (!group.current) return;
    if (reducedMotion) group.current.scale.setScalar(next);
    else group.current.scale.setScalar(MathUtils.damp(group.current.scale.x, next, 14, delta));
  });

  return (
    <group
      ref={group}
      position={[x, y, z]}
      userData={{ resourceId: id }}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        onHover(id);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        onHover(null);
        document.body.style.cursor = '';
      }}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        if (e.delta > MAX_CLICK_DRAG) return;
        e.stopPropagation();
        onSelect(id);
      }}
    >
      <mesh geometry={geometry.body} material={materials.body} castShadow={!dim} receiveShadow />
      <mesh geometry={geometry.trim} material={materials.trim} castShadow={!dim} receiveShadow />
      <mesh geometry={geometry.glow} material={materials.glow} />
    </group>
  );
}
