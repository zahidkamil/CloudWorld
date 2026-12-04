import { useGLTF } from '@react-three/drei';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type ReactElement } from 'react';
import { Color, MathUtils, type Group, type Material, type Mesh, type Object3D } from 'three';
import type { HighlightState } from '@/engine/graph/highlight';
import {
  CHANGE_TINT_EMISSIVE_MIX,
  CHANGE_TINT_GLOW,
  CHANGE_TINT_MIX,
  CHANGE_TINT_NEON_MIX,
} from './changeColors';
import { resourceHoverScale } from './resourceAffordance';
import { DIM_OPACITY } from './materials';

const MAX_CLICK_DRAG = 4;

/** Self-hosted Draco decoder (public/draco/), so GLBs load without a third-party CDN. */
export const DRACO_PATH = `${import.meta.env.BASE_URL}draco/`;

interface GltfLandmarkProps {
  id: string;
  url: string;
  scale: number;
  yOffset: number;
  x: number;
  y: number;
  z: number;
  state: HighlightState;
  /** Changes view colour for a changed resource. Undefined keeps the authored look. */
  tint?: string;
  /** Glow of the tint, from the world's scene palette (`changeGlow`). Dark worlds use less. */
  tintGlow?: number;
  hovered: boolean;
  reducedMotion: boolean;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
}

type MaterialSnapshot = {
  material: Material & {
    opacity: number;
    transparent: boolean;
    color?: Color;
    emissive?: Color;
    emissiveIntensity?: number;
  };
  opacity: number;
  transparent: boolean;
  forceSinglePass: boolean;
  color?: Color;
  emissive?: Color;
  emissiveIntensity?: number;
};

function cloneWithMaterials(source: Object3D): { scene: Object3D; materials: MaterialSnapshot[] } {
  const scene = source.clone(true);
  const materials: MaterialSnapshot[] = [];
  scene.traverse((object) => {
    const mesh = object as Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const originals = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const cloned = originals.map((m) => m.clone());
    mesh.material = Array.isArray(mesh.material) ? cloned : cloned[0]!;
    for (const material of cloned) {
      const m = material as MaterialSnapshot['material'];
      materials.push({
        material: m,
        opacity: m.opacity,
        transparent: m.transparent,
        forceSinglePass: m.forceSinglePass,
        ...(m.color ? { color: m.color.clone() } : {}),
        ...(m.emissive ? { emissive: m.emissive.clone(), emissiveIntensity: m.emissiveIntensity } : {}),
      });
    }
  });
  return { scene, materials };
}

function applyState(
  materials: MaterialSnapshot[],
  state: HighlightState,
  tint?: string,
  tintGlow = CHANGE_TINT_GLOW,
) {
  const dim = state === 'dim';
  const tintColor = tint ? new Color(tint) : null;
  for (const item of materials) {
    const material = item.material;
    material.transparent = dim || item.transparent;
    material.opacity = dim ? item.opacity * DIM_OPACITY : item.opacity;
    material.depthWrite = !dim;
    // A dimmed double-sided material would otherwise take two draw calls (back faces, then front faces).
    material.forceSinglePass = dim || item.forceSinglePass;
    // The shared Blender kit names materials by role: CW_paint, CW_glow (windows, lanterns) and CW_neon (base ring).
    const neon = /neon/i.test(material.name);
    if (item.color && material.color) {
      material.color.copy(item.color);
      if (tintColor) material.color.lerp(tintColor, neon ? CHANGE_TINT_NEON_MIX : CHANGE_TINT_MIX);
    }
    if (item.emissive && material.emissive) {
      // Selection keeps the model's authored colours: relationship identity comes from rings and lines, not a
      // cyan/gold body wash. Only the Changes view tints a model, as a light wash that keeps its painted detail.
      material.emissive.copy(item.emissive);
      material.emissiveIntensity = dim
        ? (item.emissiveIntensity ?? 0) * DIM_OPACITY
        : (item.emissiveIntensity ?? 0);
      if (tintColor) {
        const glows = (item.emissiveIntensity ?? 0) > 0 && item.emissive.getHex() !== 0;
        if (glows) {
          // The neon base ring takes the change colour; windows and lanterns keep most of their warm light.
          material.emissive.lerp(tintColor, neon ? CHANGE_TINT_NEON_MIX : CHANGE_TINT_EMISSIVE_MIX);
        } else {
          material.emissive.copy(tintColor);
          material.emissiveIntensity = tintGlow;
        }
      }
    }
    material.needsUpdate = true;
  }
}

/** A lazily loaded, cached GLB landmark from a world's library. It falls back to procedural geometry while loading. */
export function GltfLandmark({
  id,
  url,
  scale,
  yOffset,
  x,
  y,
  z,
  state,
  tint,
  tintGlow,
  hovered,
  reducedMotion,
  onSelect,
  onHover,
}: GltfLandmarkProps): ReactElement {
  const { scene: source } = useGLTF(url, DRACO_PATH);
  const asset = useMemo(() => cloneWithMaterials(source), [source]);
  const group = useRef<Group>(null);
  useFrame((_, delta) => {
    const next = resourceHoverScale(scale, hovered);
    if (!group.current) return;
    if (reducedMotion) group.current.scale.setScalar(next);
    else group.current.scale.setScalar(MathUtils.damp(group.current.scale.x, next, 14, delta));
  });

  useEffect(() => {
    applyState(asset.materials, state, tint, tintGlow);
  }, [asset, state, tint, tintGlow]);

  useEffect(
    () => () => {
      for (const item of asset.materials) item.material.dispose();
    },
    [asset],
  );

  return (
    <group
      ref={group}
      position={[x, y + yOffset, z]}
      scale={scale}
      userData={{ resourceId: id }}
      onPointerOver={(event: ThreeEvent<PointerEvent>) => {
        event.stopPropagation();
        onHover(id);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        onHover(null);
        document.body.style.cursor = '';
      }}
      onClick={(event: ThreeEvent<MouseEvent>) => {
        if (event.delta > MAX_CLICK_DRAG) return;
        event.stopPropagation();
        onSelect(id);
      }}
    >
      <primitive object={asset.scene} />
    </group>
  );
}
