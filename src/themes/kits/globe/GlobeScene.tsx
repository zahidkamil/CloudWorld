import { Html, Line, QuadraticBezierLine, useTexture } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { AdditiveBlending, Color, MathUtils } from 'three';
import type { Group, Vector3 } from 'three';
import type { InfrastructureGraph } from '@/engine/graph/types';
import { arcPoints, azRing, latLonToVector, regionLatLon, type LatLon, type Vec3 } from '@/engine/geo';
import { mapConnections, type MapConnection, type MapPlaceKey } from '@/engine/places';
import type { WorldLibrary } from '@/themes/library';

const PLANET_RADIUS = 6;
const CAMERA_DISTANCE = 24;
const MASK_URL = `${import.meta.env.BASE_URL}globe/land-mask.png`;
const GLOBAL_POINT: Vec3 = { x: -3.8, y: 4.7, z: 3.2 };

function pointFor(key: MapPlaceKey, graph: InfrastructureGraph): LatLon | Vec3 | null {
  if (key === 'global') return GLOBAL_POINT;
  if (key.startsWith('region:')) return regionLatLon(key.slice('region:'.length));
  const az = key.slice('az:'.length);
  const region = graph.regions.find((r) => r.azs.includes(az));
  return region ? (azRing(region.name, region.azs).get(az) ?? null) : null;
}

const isVec = (value: LatLon | Vec3): value is Vec3 => 'x' in value;
const asTuple = (v: Vec3): [number, number, number] => [v.x, v.y, v.z];

/** Simple deterministic star placement: no random frame-to-frame twinkling and no shared mutable state. */
function stars(count = 480): Float32Array {
  let seed = 0x6d2b79f5;
  const random = () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const out = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    const theta = random() * Math.PI * 2;
    const phi = Math.acos(2 * random() - 1);
    const r = 44 + random() * 24;
    out[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
    out[i * 3 + 1] = Math.cos(phi) * r;
    out[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
  }
  return out;
}

function OrbitCamera() {
  const camera = useThree((s) => s.camera);
  const controls = useThree((s) => s.controls) as { target?: Vector3; update?: () => void } | null;
  useEffect(() => {
    camera.position.set(0, 3.6, CAMERA_DISTANCE);
    camera.up.set(0, 1, 0);
    controls?.target?.set(0, 0, 0);
    controls?.update?.();
  }, [camera, controls]);
  return null;
}

function Planet({ library }: { library: WorldLibrary }): ReactElement {
  const globe = library.globe!;
  const mask = useTexture(MASK_URL);
  const uniforms = useMemo(
    () => ({
      landMask: { value: mask },
      ocean: { value: new Color(globe.ocean) },
      land: { value: new Color(globe.land) },
      coast: { value: new Color(globe.coast) },
      ice: { value: new Color(globe.ice) },
    }),
    [globe.coast, globe.ice, globe.land, globe.ocean, mask],
  );
  return (
    <>
      <mesh>
        <sphereGeometry args={[PLANET_RADIUS, 80, 48]} />
        <shaderMaterial
          uniforms={uniforms}
          vertexShader={`varying vec2 vUv; varying vec3 vNormal; void main() { vUv = uv; vNormal = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`}
          fragmentShader={`uniform sampler2D landMask; uniform vec3 ocean; uniform vec3 land; uniform vec3 coast; uniform vec3 ice; varying vec2 vUv; varying vec3 vNormal;
            void main() { float m = texture2D(landMask, vUv).r; float landAmount = smoothstep(0.12, 0.72, m); float edge = smoothstep(0.04, 0.26, m) * (1.0 - smoothstep(0.32, 0.72, m)); float polar = smoothstep(0.78, 0.96, abs(vNormal.y)); vec3 colour = mix(ocean, land, landAmount); colour = mix(colour, coast, edge * 0.8); colour = mix(colour, ice, polar * 0.7); float light = 0.60 + 0.40 * max(vNormal.z * 0.5 + vNormal.y * 0.55, 0.0); gl_FragColor = vec4(colour * light, 1.0); }`}
        />
      </mesh>
      <mesh scale={1.045}>
        <sphereGeometry args={[PLANET_RADIUS, 80, 48]} />
        <shaderMaterial
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
          uniforms={{ atmosphere: { value: new Color(globe.atmosphere) } }}
          vertexShader={`varying vec3 vNormal; void main() { vNormal = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`}
          fragmentShader={`uniform vec3 atmosphere; varying vec3 vNormal; void main() { float rim = pow(1.0 - abs(vNormal.z), 3.0); gl_FragColor = vec4(atmosphere, rim * 0.48); }`}
        />
      </mesh>
    </>
  );
}

function MapArcs({
  graph,
  selectedId,
}: {
  graph: InfrastructureGraph;
  selectedId: string | null;
}): ReactElement {
  const links = useMemo(() => mapConnections(graph), [graph]);
  const [hovered, setHovered] = useState<string | null>(null);
  const selectedHasArcs = Boolean(selectedId && links.some((l) => l.resourceIds.includes(selectedId)));
  const render = (link: MapConnection) => {
    const a = pointFor(link.from, graph);
    const b = pointFor(link.to, graph);
    if (!a || !b) return null;
    const key = `${link.level}:${link.region ?? ''}:${link.from}>${link.to}`;
    const active = Boolean(selectedId && link.resourceIds.includes(selectedId));
    const muted = selectedHasArcs && !active;
    const color = active ? '#ffffff' : link.level === 'world' ? '#ff8a3d' : '#7df9ff';
    const opacity = active ? 0.96 : muted ? 0.035 : link.level === 'world' ? 0.42 : 0.25;
    const width = Math.min(1.5 + Math.log2(link.count + 1), 4.2) + (active ? 1.2 : 0);
    const common = {
      color,
      lineWidth: width,
      transparent: true,
      opacity,
      depthWrite: false,
      onPointerOver: (e: { stopPropagation: () => void }) => {
        e.stopPropagation();
        setHovered(key);
      },
      onPointerOut: () => setHovered(null),
    };
    let midpoint: Vec3;
    let line: ReactElement;
    if (isVec(a) || isVec(b)) {
      const start = isVec(a) ? a : latLonToVector(a, PLANET_RADIUS + 0.22);
      const end = isVec(b) ? b : latLonToVector(b, PLANET_RADIUS + 0.22);
      midpoint = {
        x: (start.x + end.x) / 2,
        y: Math.max(start.y, end.y) + 1.2,
        z: (start.z + end.z) / 2 + 0.4,
      };
      line = (
        <QuadraticBezierLine start={asTuple(start)} end={asTuple(end)} mid={asTuple(midpoint)} {...common} />
      );
    } else {
      const points = arcPoints(
        a,
        b,
        PLANET_RADIUS + 0.2,
        link.level === 'world' ? 36 : 16,
        link.level === 'world' ? 0.24 : 0.08,
      );
      midpoint = points[Math.floor(points.length / 2)]!;
      line = <Line points={points.map(asTuple)} {...common} />;
    }
    return (
      <group key={key}>
        {line}
        {(hovered === key || active) && (
          <Html
            position={asTuple(midpoint)}
            center
            distanceFactor={10}
            zIndexRange={[7, 0]}
            className="globe-link-label"
          >
            {link.count} {link.count === 1 ? 'connection' : 'connections'}
          </Html>
        )}
      </group>
    );
  };
  return <group>{links.map(render)}</group>;
}

function RegionPins({ graph }: { graph: InfrastructureGraph }): ReactElement {
  return (
    <group>
      {graph.regions.map((region) => {
        const pos = latLonToVector(regionLatLon(region.name), PLANET_RADIUS + 0.18);
        return (
          <group key={region.name} position={[pos.x, pos.y, pos.z]}>
            <mesh>
              <sphereGeometry args={[0.13, 12, 8]} />
              <meshStandardMaterial
                color="#ffffff"
                emissive="#7df9ff"
                emissiveIntensity={1.5}
                toneMapped={false}
              />
            </mesh>
            <mesh position={[0, 0.14, 0]}>
              <cylinderGeometry args={[0.014, 0.014, 0.32, 6]} />
              <meshBasicMaterial color="#7df9ff" toneMapped={false} />
            </mesh>
            <Html
              position={[0, 0.42, 0]}
              center
              distanceFactor={10}
              zIndexRange={[7, 0]}
              className="globe-pin-label"
            >
              {region.name}
            </Html>
          </group>
        );
      })}
      {/* Every Availability Zone sits on a small ring around its Region pin. */}
      {graph.regions.flatMap((region) =>
        [...azRing(region.name, region.azs).entries()].map(([az, point]) => {
          const pos = latLonToVector(point, PLANET_RADIUS + 0.1);
          return (
            <group key={az} position={[pos.x, pos.y, pos.z]}>
              <mesh>
                <sphereGeometry args={[0.065, 10, 8]} />
                <meshBasicMaterial color="#ffd479" toneMapped={false} />
              </mesh>
              <Html
                position={[0, 0.2, 0]}
                center
                distanceFactor={10}
                zIndexRange={[6, 0]}
                className="globe-az-label"
              >
                {az.slice(region.name.length)}
              </Html>
            </group>
          );
        }),
      )}
      {/* Account-wide IAM, Route 53 and other Global resources live on a tiny satellite, not on a continent. */}
      <group position={asTuple(GLOBAL_POINT)} rotation={[0.2, 0.55, -0.16]}>
        <mesh>
          <boxGeometry args={[0.38, 0.26, 0.26]} />
          <meshStandardMaterial color="#d7deee" metalness={0.65} roughness={0.35} />
        </mesh>
        <mesh position={[-0.52, 0, 0]}>
          <boxGeometry args={[0.62, 0.04, 0.34]} />
          <meshBasicMaterial color="#5a9df5" toneMapped={false} />
        </mesh>
        <mesh position={[0.52, 0, 0]}>
          <boxGeometry args={[0.62, 0.04, 0.34]} />
          <meshBasicMaterial color="#5a9df5" toneMapped={false} />
        </mesh>
        <mesh position={[0, 0.22, 0]}>
          <sphereGeometry args={[0.1, 8, 6]} />
          <meshBasicMaterial color="#ffd479" toneMapped={false} />
        </mesh>
        <Html
          position={[0, 0.45, 0]}
          center
          distanceFactor={10}
          zIndexRange={[7, 0]}
          className="globe-pin-label"
        >
          Global
        </Html>
      </group>
    </group>
  );
}

/** The space-level globe: shared land shape, per-world colours, region pins and a global satellite. */
export function GlobeScene({
  graph,
  library,
  selectedId,
}: {
  graph: InfrastructureGraph;
  library: WorldLibrary;
  selectedId: string | null;
}): ReactElement | null {
  const positions = useMemo(() => stars(), []);
  const world = useRef<Group>(null);
  useFrame((_, delta) => {
    if (world.current) world.current.rotation.y += MathUtils.degToRad(library.globe?.spin ?? 0) * delta;
  });
  if (!library.globe) return null;
  return (
    <>
      <color attach="background" args={[library.globe.space]} />
      <ambientLight intensity={0.2} />
      <directionalLight position={[8, 6, 10]} color="#ffffff" intensity={1.8} />
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        </bufferGeometry>
        <pointsMaterial color={library.globe.stars} size={0.12} sizeAttenuation transparent opacity={0.9} />
      </points>
      <group ref={world}>
        <Planet library={library} />
        <MapArcs graph={graph} selectedId={selectedId} />
        <RegionPins graph={graph} />
      </group>
      <OrbitCamera />
    </>
  );
}
