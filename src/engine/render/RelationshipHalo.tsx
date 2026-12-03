import { useFrame } from '@react-three/fiber';
import { useRef, type ReactElement } from 'react';
import { AdditiveBlending, type Group } from 'three';
import type { HighlightState } from '@/engine/graph/highlight';
import { HIGHLIGHT_COLOR } from './materials';

/**
 * A linked resource gets one restrained luminous ground ring. Dependency = cyan, shared peer = amber.
 * The Blender model keeps its authored colours and structure; the pulse freezes when reduced motion is requested.
 */
export function RelationshipHalo({
  x,
  z,
  state,
  reducedMotion,
}: {
  x: number;
  z: number;
  state: Extract<HighlightState, 'dependency' | 'peer'>;
  reducedMotion: boolean;
}): ReactElement {
  const ring = useRef<Group>(null);
  const color = HIGHLIGHT_COLOR[state];
  const phase = state === 'dependency' ? 0 : Math.PI;
  useFrame(({ clock }) => {
    if (reducedMotion) return;
    const t = clock.getElapsedTime();
    const pulse = 1 + Math.sin(t * 2.8 + phase) * 0.12;
    ring.current?.scale.setScalar(pulse);
  });
  return (
    <group position={[x, 0, z]}>
      <group ref={ring} position={[0, 0.24, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.28, 1.48, 36]} />
          <meshBasicMaterial
            color={color}
            transparent
            opacity={state === 'dependency' ? 0.9 : 0.72}
            blending={AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      </group>
    </group>
  );
}
