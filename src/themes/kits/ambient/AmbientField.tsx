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
import type { LayoutDistrict } from '@/engine/layout/types';
import {
  libraryAssetUrl,
  type LibraryActor,
  type LibraryActorKind,
  type LibraryActorPlacement,
  type WorldLibrary,
} from '@/themes/library';
import { ROAD_TOP, SIDEWALK_TOP, STREET_BASE } from '@/themes/kits/streets/StreetField';
import { planAmbientActors, sampleActorRoute, type ActorRoute } from './ambientPlan';

const GROUND: Record<LibraryActorPlacement, number> = {
  lane: ROAD_TOP + 0.015,
  sidewalk: SIDEWALK_TOP + 0.015,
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

function partMotion(
  target: Matrix4,
  partName: string,
  kind: LibraryActorKind,
  phase: number,
  scratch: { position: Vector3; rotation: Euler; quaternion: Quaternion; scale: Vector3 },
): void {
  const name = partName.toLowerCase();
  let rx = 0;
  let ry = 0;
  let rz = 0;
  const left = name.endsWith('l') || name.includes('left');
  const side = left ? -1 : 1;

  if (kind === 'walker') {
    if (name.startsWith('leg')) {
      const diagonal = name.includes('rear') ? -side : side;
      rx = Math.sin(phase) * 0.62 * diagonal;
    } else if (name.startsWith('arm')) {
      rx = Math.sin(phase) * 0.48 * -side;
    } else if (name.includes('tail')) {
      ry = Math.sin(phase * 1.7) * 0.6;
    }
  } else if (kind === 'vehicle') {
    if (name.startsWith('wheel')) rx = -phase * 1.8;
  } else if (kind === 'flyer') {
    if (name.startsWith('wing')) rz = side * (0.18 + Math.sin(phase * 2.4) * 0.72);
    else if (name.includes('tail')) ry = Math.sin(phase * 0.8) * 0.2;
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
        const bob =
          actor.kind === 'walker'
            ? Math.abs(Math.sin(cycle)) * 0.025
            : actor.kind === 'vehicle'
              ? Math.sin(cycle * 0.25) * 0.006
              : 0;
        scratch.position.set(pose.x, GROUND[actor.placement] + pose.y + bob, pose.z);
        scratch.rotation.set(0, pose.yaw, 0);
        scratch.quaternion.setFromEuler(scratch.rotation);
        scratch.actorMatrix.compose(scratch.position, scratch.quaternion, scratch.scale);
        partMotion(scratch.motionMatrix, part.name, actor.kind, cycle, scratch.motion);
        scratch.finalMatrix.copy(scratch.actorMatrix).multiply(part.matrix).multiply(scratch.motionMatrix);
        mesh.setMatrixAt(index, scratch.finalMatrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
    [actor.kind, actor.placement, actor.scale, part.matrix, part.name, reducedMotion, routes, scratch],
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
      castShadow={actor.placement !== 'sky'}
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
  lightingPreset,
  reducedMotion,
  opacity = 1,
}: {
  library: WorldLibrary;
  districts: LayoutDistrict[];
  lightingPreset: 'day' | 'night';
  reducedMotion: boolean;
  opacity?: number;
}): ReactElement | null {
  const actors = library.ambient?.actors;
  const groups = useMemo(
    () => (actors ? planAmbientActors(districts, actors, lightingPreset) : []),
    [actors, districts, lightingPreset],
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
