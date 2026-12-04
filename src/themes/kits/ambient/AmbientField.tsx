import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, type ReactElement } from 'react';
import {
  DynamicDrawUsage,
  Euler,
  Matrix4,
  Quaternion,
  Vector3,
  type BufferGeometry,
  type InstancedMesh,
  type Material,
  type Mesh,
} from 'three';
import { DRACO_PATH } from '@/engine/render/GltfLandmark';
import type { LayoutDistrict, LayoutLot } from '@/engine/layout/types';
import {
  libraryAssetUrl,
  type LibraryActor,
  type LibraryActorKind,
  type LibraryActorMotion,
  type LibraryActorPlacement,
  type WorldLibrary,
} from '@/themes/library';
import { ROAD_TOP, SIDEWALK_TOP, STREET_BASE } from '@/themes/kits/streets/StreetField';
import { planAmbientActors, sampleActorRoute, type ActorRoute } from './ambientPlan';

const GROUND: Record<LibraryActorPlacement, number> = {
  lane: ROAD_TOP + 0.015,
  sidewalk: SIDEWALK_TOP + 0.015,
  lot: STREET_BASE + 0.015,
  sky: STREET_BASE,
  water: STREET_BASE,
};

interface ActorPart {
  name: string;
  geometry: BufferGeometry;
  material: Material | Material[];
  matrix: Matrix4;
}

/** `cw_legL_paint` -> `legL`; unlabelled meshes move with the actor body. */
function actorPartName(meshName: string): string {
  const match = /^cw_(.+)_(?:paint|glow|neon)(?:\.\d+)?$/i.exec(meshName);
  return match?.[1] ?? 'body';
}

function resolvedMotion(kind: LibraryActorKind, motion?: LibraryActorMotion): LibraryActorMotion {
  if (motion) return motion;
  if (kind === 'vehicle') return 'cruise';
  if (kind === 'flyer') return 'glide';
  if (kind === 'swimmer') return 'swim';
  return 'stride';
}

function partMotion(
  target: Matrix4,
  partName: string,
  kind: LibraryActorKind,
  configuredMotion: LibraryActorMotion | undefined,
  phase: number,
  scratch: { position: Vector3; rotation: Euler; quaternion: Quaternion; scale: Vector3 },
): void {
  const name = partName.toLowerCase();
  const motion = resolvedMotion(kind, configuredMotion);
  let rx = 0;
  let ry = 0;
  let rz = 0;
  const left = name.endsWith('l') || name.includes('left');
  const side = left ? -1 : 1;

  if (kind === 'walker') {
    const frequency =
      motion === 'skitter' ? 1.75 : motion === 'trot' ? 1.45 : motion === 'shamble' ? 0.62 : 1;
    const gait = phase * frequency;
    const amplitude =
      motion === 'float'
        ? 0.08
        : motion === 'stalk'
          ? 0.32
          : motion === 'shamble'
            ? 0.42
            : motion === 'lumber'
              ? 0.5
              : motion === 'skitter'
                ? 0.72
                : 0.62;
    if (name.startsWith('leg')) {
      const diagonal = name.includes('rear') ? -side : side;
      const uneven = motion === 'shamble' && !left ? 0.55 : 1;
      rx = Math.sin(gait) * amplitude * diagonal * uneven;
    } else if (name.startsWith('arm')) {
      if (motion === 'shamble') rx = -0.7 + Math.sin(gait * 0.7) * 0.16 * side;
      else if (motion === 'lumber') rx = Math.sin(gait) * 0.58 * -side;
      else rx = Math.sin(gait) * amplitude * 0.75 * -side;
    } else if (name.includes('tail')) {
      ry = Math.sin(gait * 1.7) * (motion === 'trot' ? 0.72 : 0.5);
    } else if (name.includes('cape') || name.includes('coat') || name.includes('bandage')) {
      rx = 0.05 + Math.sin(gait * 0.55) * 0.12;
      ry = Math.sin(gait * 0.4) * 0.1;
    }
  } else if (kind === 'vehicle') {
    if (name.startsWith('wheel')) rx = -phase * 1.8;
  } else if (kind === 'flyer') {
    const flutter = motion === 'flutter';
    if (name.startsWith('wing')) {
      const wave = Math.sin(phase * (flutter ? 8 : 2.4));
      rz = side * ((flutter ? 0.12 : 0.18) + wave * (flutter ? 0.92 : 0.55));
    } else if (name.includes('tail') || name.includes('cape')) {
      ry = Math.sin(phase * (flutter ? 2.2 : 0.8)) * (flutter ? 0.35 : 0.2);
    }
  } else if (kind === 'swimmer') {
    if (name.includes('tail') || name.includes('fin')) ry = side * Math.sin(phase * 1.8) * 0.5;
  }

  scratch.position.set(0, 0, 0);
  scratch.rotation.set(rx, ry, rz);
  scratch.quaternion.setFromEuler(scratch.rotation);
  scratch.scale.set(1, 1, 1);
  target.compose(scratch.position, scratch.quaternion, scratch.scale);
}

function AnimatedPart({
  actor,
  part,
  routes,
  reducedMotion,
}: {
  actor: LibraryActor;
  part: ActorPart;
  routes: ActorRoute[];
  reducedMotion: boolean;
}): ReactElement {
  const ref = useRef<InstancedMesh>(null);
  const scratch = useMemo(
    () => ({
      actorMatrix: new Matrix4(),
      motionMatrix: new Matrix4(),
      finalMatrix: new Matrix4(),
      position: new Vector3(),
      rotation: new Euler(),
      quaternion: new Quaternion(),
      scale: new Vector3(),
      motion: {
        position: new Vector3(),
        rotation: new Euler(),
        quaternion: new Quaternion(),
        scale: new Vector3(),
      },
    }),
    [],
  );
  const updateMatrices = useCallback(
    (elapsed: number) => {
      const mesh = ref.current;
      if (!mesh) return;
      scratch.scale.set(actor.scale, actor.scale, actor.scale);

      routes.forEach((route, index) => {
        const routeTime = reducedMotion ? 0 : elapsed;
        const pose = sampleActorRoute(route, routeTime);
        const cycle = reducedMotion ? route.posePhase * Math.PI * 2 : pose.cycle;
        const motion = resolvedMotion(actor.kind, actor.motion);
        const bob =
          actor.kind === 'walker'
            ? motion === 'float'
              ? (Math.sin(cycle * 0.55) + 1) * 0.035
              : Math.abs(Math.sin(cycle)) * (motion === 'lumber' ? 0.035 : motion === 'skitter' ? 0.03 : 0.02)
            : actor.kind === 'vehicle'
              ? Math.sin(cycle * 0.25) * 0.006
              : 0;
        const sway =
          actor.kind === 'walker'
            ? Math.sin(cycle * (motion === 'shamble' ? 0.45 : 0.8)) *
              (motion === 'shamble' ? 0.1 : motion === 'lumber' ? 0.055 : motion === 'stalk' ? 0.025 : 0.035)
            : 0;
        scratch.position.set(pose.x, GROUND[actor.placement] + pose.y + bob, pose.z);
        scratch.rotation.set(0, pose.yaw, sway);
        scratch.quaternion.setFromEuler(scratch.rotation);
        scratch.actorMatrix.compose(scratch.position, scratch.quaternion, scratch.scale);
        partMotion(scratch.motionMatrix, part.name, actor.kind, actor.motion, cycle, scratch.motion);
        scratch.finalMatrix.copy(scratch.actorMatrix).multiply(part.matrix).multiply(scratch.motionMatrix);
        mesh.setMatrixAt(index, scratch.finalMatrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
    [
      actor.kind,
      actor.motion,
      actor.placement,
      actor.scale,
      part.matrix,
      part.name,
      reducedMotion,
      routes,
      scratch,
    ],
  );

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    updateMatrices(0);
  }, [updateMatrices]);
  useFrame((state) => {
    if (!reducedMotion) updateMatrices(state.clock.elapsedTime);
  });

  return (
    <instancedMesh
      ref={ref}
      args={[part.geometry, part.material, routes.length]}
      castShadow={false}
      receiveShadow={actor.placement !== 'sky'}
      frustumCulled={false}
    />
  );
}

function ActorInstances({
  actor,
  routes,
  url,
  opacity,
  reducedMotion,
}: {
  actor: LibraryActor;
  routes: ActorRoute[];
  url: string;
  opacity: number;
  reducedMotion: boolean;
}): ReactElement {
  const { scene } = useGLTF(url, DRACO_PATH);
  const parts = useMemo(() => {
    scene.updateMatrixWorld(true);
    const result: ActorPart[] = [];
    scene.traverse((object) => {
      const mesh = object as Mesh;
      if (!mesh.isMesh) return;
      const sources = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const materials = sources.map((source) => {
        const material = source.clone();
        material.transparent = opacity < 1 || material.transparent;
        material.opacity *= opacity;
        material.depthWrite = opacity >= 0.99 && material.depthWrite;
        // A faded double-sided material would otherwise take two draw calls (back faces, then front faces).
        material.forceSinglePass = opacity < 1 || material.forceSinglePass;
        return material;
      });
      result.push({
        name: actorPartName(mesh.name),
        geometry: mesh.geometry,
        material: Array.isArray(mesh.material) ? materials : materials[0]!,
        matrix: mesh.matrixWorld.clone(),
      });
    });
    return result;
  }, [opacity, scene]);

  useEffect(
    () => () => {
      for (const part of parts) {
        const materials = Array.isArray(part.material) ? part.material : [part.material];
        for (const material of materials) material.dispose();
      }
    },
    [parts],
  );

  return (
    <>
      {parts.map((part, index) => (
        <AnimatedPart
          key={`${part.name}:${index}`}
          actor={actor}
          part={part}
          routes={routes}
          reducedMotion={reducedMotion}
        />
      ))}
    </>
  );
}

/** Per-world Blender actors on deterministic shared paths. Actors are decorative and never selectable. */
export function AmbientField({
  library,
  districts,
  lots,
  lightingPreset,
  reducedMotion,
  opacity = 1,
}: {
  library: WorldLibrary;
  districts: LayoutDistrict[];
  lots: LayoutLot[];
  lightingPreset: 'day' | 'night';
  reducedMotion: boolean;
  opacity?: number;
}): ReactElement | null {
  const actors = library.ambient?.actors;
  const groups = useMemo(
    () => (actors ? planAmbientActors(districts, actors, lightingPreset, lots) : []),
    [actors, districts, lightingPreset, lots],
  );
  if (!actors || groups.length === 0) return null;

  return (
    <group>
      {groups.map(({ actor, routes }, index) =>
        routes.length > 0 ? (
          <Suspense key={`${actor.file}:${index}`} fallback={null}>
            <ActorInstances
              actor={actor}
              routes={routes}
              url={libraryAssetUrl(library, actor.file)}
              opacity={opacity}
              reducedMotion={reducedMotion}
            />
          </Suspense>
        ) : null,
      )}
    </group>
  );
}
