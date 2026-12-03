import { useFrame } from '@react-three/fiber';
import { useMemo, useRef, type ReactElement } from 'react';
import { AdditiveBlending, BackSide, Color, Vector3, type Group } from 'three';
import type { LibrarySky } from '@/themes/library';

export interface SkyPoint {
  x: number;
  y: number;
  z: number;
  scale: number;
}

/** Deterministic point cloud. A world never gets a different sky after a reload. */
export function skyPoints(count: number, radius: number, seed = 0x6d2b79f5): SkyPoint[] {
  let state = seed >>> 0;
  const random = () => {
    state = (Math.imul(state ^ (state >>> 15), 1 | state) + 0x6d2b79f5) >>> 0;
    return state / 4294967296;
  };
  return Array.from({ length: count }, () => {
    const a = random() * Math.PI * 2;
    // Keep celestial decoration mostly above the horizon, with some low points for depth.
    const y = (0.05 + random() * 0.7) * radius;
    const ring = Math.sqrt(Math.max(radius * radius - y * y, 0));
    return { x: Math.cos(a) * ring, y, z: Math.sin(a) * ring, scale: 0.65 + random() * 0.7 };
  });
}

function Celestial({
  body,
  radius,
}: {
  body: NonNullable<LibrarySky['sun'] | LibrarySky['moon']>;
  radius: number;
}): ReactElement {
  const direction = useMemo(
    () => new Vector3(...body.direction).normalize().multiplyScalar(radius * 0.72),
    [body.direction, radius],
  );
  return (
    <group position={direction}>
      <mesh>
        <sphereGeometry args={[body.size, 24, 16]} />
        <meshBasicMaterial color={body.color} toneMapped={false} fog={false} />
      </mesh>
      <mesh scale={1.65}>
        <sphereGeometry args={[body.size, 24, 16]} />
        <meshBasicMaterial
          color={body.halo}
          transparent
          opacity={0.16}
          blending={AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
          fog={false}
        />
      </mesh>
    </group>
  );
}

function Stars({ sky, radius }: { sky: LibrarySky; radius: number }): ReactElement | null {
  const points = useMemo(
    () => skyPoints(sky.stars?.count ?? 0, radius * 0.88, 0x1234abcd),
    [radius, sky.stars?.count],
  );
  if (!sky.stars || points.length === 0) return null;
  const positions = new Float32Array(points.flatMap((p) => [p.x, p.y, p.z]));
  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        color={sky.stars.color}
        size={sky.stars.size}
        transparent
        opacity={sky.stars.opacity}
        depthWrite={false}
        toneMapped={false}
        fog={false}
      />
    </points>
  );
}

function Clouds({
  sky,
  radius,
  reducedMotion,
}: {
  sky: LibrarySky;
  radius: number;
  reducedMotion: boolean;
}): ReactElement | null {
  const group = useRef<Group>(null);
  const points = useMemo(
    () => skyPoints(sky.clouds?.count ?? 0, radius * 0.64, 0xc10d5eed),
    [radius, sky.clouds?.count],
  );
  useFrame((_, delta) => {
    if (!reducedMotion && group.current && sky.clouds)
      group.current.rotation.y += delta * sky.clouds.speed * 0.003;
  });
  if (!sky.clouds || points.length === 0) return null;
  return (
    <group ref={group}>
      {points.map((p, i) => (
        <group
          key={i}
          position={[p.x, p.y * 0.55, p.z]}
          rotation={[0, Math.atan2(p.x, p.z), 0]}
          scale={p.scale}
        >
          {[-0.7, 0, 0.72].map((x, j) => (
            <mesh key={j} position={[x, j === 1 ? 0.2 : 0, 0]} scale={[1.2 - j * 0.12, 0.5 + j * 0.1, 0.72]}>
              <icosahedronGeometry args={[0.8, 1]} />
              <meshBasicMaterial
                color={sky.clouds!.color}
                transparent
                opacity={sky.clouds!.opacity}
                depthWrite={false}
                fog={false}
              />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

/** World-specific gradient, celestial body and restrained weather, visible only in the flat diorama. */
export function SkyDome({
  sky,
  worldRadius,
  reducedMotion,
}: {
  sky: LibrarySky;
  worldRadius: number;
  reducedMotion: boolean;
}): ReactElement {
  const radius = Math.max(72, worldRadius * 3.8);
  const uniforms = useMemo(
    () => ({
      top: { value: new Color(sky.top) },
      horizon: { value: new Color(sky.horizon) },
      bottom: { value: new Color(sky.bottom) },
      mist: { value: new Color(sky.mist?.color ?? sky.horizon) },
      mistOpacity: { value: sky.mist?.opacity ?? 0 },
    }),
    [sky.bottom, sky.horizon, sky.mist?.color, sky.mist?.opacity, sky.top],
  );
  return (
    <group>
      <mesh scale={radius} renderOrder={-1000}>
        <sphereGeometry args={[1, 48, 24]} />
        <shaderMaterial
          side={BackSide}
          depthWrite={false}
          uniforms={uniforms}
          vertexShader={`varying float vY; void main(){ vY = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`}
          fragmentShader={`uniform vec3 top; uniform vec3 horizon; uniform vec3 bottom; uniform vec3 mist; uniform float mistOpacity; varying float vY; void main(){ float up=smoothstep(0.0,0.75,vY); float down=smoothstep(-0.65,0.0,vY); vec3 low=mix(bottom,horizon,down); vec3 colour=mix(low,top,up); float haze=exp(-abs(vY)*9.0)*mistOpacity; gl_FragColor=vec4(mix(colour,mist,haze),1.0); }`}
        />
      </mesh>
      <Stars sky={sky} radius={radius} />
      <Clouds sky={sky} radius={radius} reducedMotion={reducedMotion} />
      {sky.sun && <Celestial body={sky.sun} radius={radius} />}
      {sky.moon && <Celestial body={sky.moon} radius={radius} />}
    </group>
  );
}
