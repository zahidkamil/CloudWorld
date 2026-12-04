import { QuadraticBezierLine } from '@react-three/drei';
import { Suspense } from 'react';
import { AmbientField } from '@/themes/kits/ambient/AmbientField';
import { FillField } from '@/themes/kits/fill/FillField';
import { PropField } from '@/themes/kits/streets/PropField';
import { StreetField } from '@/themes/kits/streets/StreetField';
import { resolveLibraryModel, type WorldLibrary } from '@/themes/library';
import { useMemo, type ReactElement } from 'react';
import type { ChangeKind } from '@/engine/graph/changes';
import type { Highlights } from '@/engine/graph/highlight';
import type { InfrastructureGraph } from '@/engine/graph/types';
import type { WorldLayout } from '@/engine/layout/types';
import { azTint, mixHex, regionAccents } from '@/themes/variation';
import { Beacon } from './Beacon';
import { CameraRig, type FocusTarget } from './CameraRig';
import { CHANGE_COLOR, CHANGE_TINT_GLOW } from './changeColors';
import { Decor } from './Decor';
import { Island } from './Island';
import { GltfLandmark } from './GltfLandmark';
import { Landmark, type LandmarkLook } from './Landmark';
import { RelationshipHalo } from './RelationshipHalo';
import { ResourceLabel } from './ResourceLabel';
import { isPriorityLabel, shouldShowResourceLabel } from './resourceLabelVisibility';
import { landmarkKindOf, LANDMARK_HEIGHT, type LandmarkKind } from './landmarkKind';
import type { ScenePalette } from './palette';

const PAD_TOP = 0.1;
const LINK_COLOR = { dependency: '#5eead4', peer: '#fde68a' } as const;

interface WorldSceneProps {
  graph: InfrastructureGraph | null;
  /** Loaded from public/worlds/<id>/library.json. Null means procedural fallback. */
  library: WorldLibrary | null;
  layout: WorldLayout;
  palette: ScenePalette;
  highlights: Highlights;
  /** Changes view: resources to tint and the change that picks their colour. Empty when the view is off. */
  changeTints: ReadonlyMap<string, ChangeKind>;
  /** The Changes view is on, so unchanged scenery recedes as it does for a selection. */
  changeFocus: boolean;
  selectedId: string | null;
  hoveredId: string | null;
  showLabels: boolean;
  focusId: string | null;
  focusNonce: number;
  fitNonce: number;
  reducedMotion: boolean;
  lightingPreset: 'day' | 'night';
  /** Pixels covered by side panels. The scene is framed in the free area between them. */
  insets: { left: number; right: number };
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
}

interface Placed {
  id: string;
  label: string;
  name: string;
  type: string;
  model: ReturnType<typeof resolveLibraryModel>;
  kind: LandmarkKind;
  x: number;
  z: number;
  look: LandmarkLook;
}

/** Draws the layout of a graph: islands, districts, landmarks, highlights, and the camera rig. */
export function WorldScene({
  graph,
  library,
  layout,
  palette,
  highlights,
  changeTints,
  changeFocus,
  selectedId,
  hoveredId,
  showLabels,
  focusId,
  focusNonce,
  fitNonce,
  reducedMotion,
  lightingPreset,
  insets,
  onSelect,
  onHover,
}: WorldSceneProps): ReactElement {
  const accents = useMemo(
    () =>
      regionAccents(
        palette.accent,
        layout.islands.filter((i) => i.kind === 'region').map((i) => i.name),
      ),
    [layout.islands, palette.accent],
  );
  const islandAccent = (kind: string, name: string) =>
    kind === 'region' ? (accents.get(name) ?? palette.accent) : kind === 'global' ? palette.glow : '#94a3b8';

  const placed = useMemo(() => {
    if (!graph) return [] as Placed[];
    const byId = new Map(graph.resources.map((r) => [r.id, r]));
    const districtById = new Map(layout.districts.map((d) => [d.id, d]));
    return layout.lots.flatMap((lot) => {
      const r = byId.get(lot.resourceId);
      const district = districtById.get(lot.districtId);
      if (!r || !district) return [];
      const accent = district.region ? (accents.get(district.region) ?? palette.accent) : palette.accent;
      const tint = district.az ? azTint(accent, district.az) : accent;
      return [
        {
          id: r.id,
          label: r.label,
          name: r.name,
          type: r.type,
          model: resolveLibraryModel(library, r.type, r.family, r.attributes),
          kind: landmarkKindOf(r.type, r.category),
          x: lot.x,
          z: lot.z,
          look: {
            body: mixHex(palette.base, accent, 0.07),
            trim: mixHex(palette.roof, tint, 0.45),
            glow: palette.glow,
          },
        },
      ];
    });
  }, [graph, layout, accents, palette, library]);

  const positionOf = useMemo(() => new Map(placed.map((p) => [p.id, p])), [placed]);
  const topOf = (id: string) => {
    const p = positionOf.get(id);
    return PAD_TOP + (p?.model?.height ?? LANDMARK_HEIGHT[p?.kind ?? 'block'] ?? 2);
  };
  const selected = selectedId ? positionOf.get(selectedId) : undefined;
  const focusPlaced = focusId ? positionOf.get(focusId) : undefined;
  const focus: FocusTarget | null = focusPlaced
    ? { nonce: focusNonce, x: focusPlaced.x, y: PAD_TOP + 1.2, z: focusPlaced.z }
    : null;
  const radius = layout.bounds.radius;
  const fog = palette.fog ?? 1;
  const layoutKey = `${layout.lots.length}:${layout.islands.map((i) => i.id).join(',')}`;
  const focusActive =
    changeFocus || Boolean(selectedId) || [...highlights.states.values()].some((state) => state === 'type');
  const sceneryOpacity = focusActive ? 0.12 : 1;
  // Each world sets how strongly a changed model glows (`changeGlow` in its scene palette); dark scenes use less.
  const changeGlow = palette.changeGlow ?? CHANGE_TINT_GLOW;
  // A selection or the Changes view narrows the Labels button to the resources in focus.
  const labelFocus = Boolean(selectedId) || changeFocus;
  const streetOpacity = focusActive ? 0.24 : 1;

  return (
    <>
      <fog attach="fog" args={[palette.background, (radius * 2.6) / fog, (radius * 8) / fog]} />
      <hemisphereLight args={[palette.skyLight, palette.groundLight, palette.fillIntensity]} />
      <directionalLight
        color={palette.keyLight}
        intensity={palette.keyIntensity}
        position={[radius * 0.9, radius * 1.3, radius * 0.7]}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-radius * 1.05}
        shadow-camera-right={radius * 1.05}
        shadow-camera-top={radius * 1.05}
        shadow-camera-bottom={-radius * 1.05}
        shadow-camera-near={1}
        shadow-camera-far={radius * 5}
        shadow-bias={-0.0006}
      />

      {layout.islands.map((island) => (
        <group key={island.id}>
          <Island
            island={island}
            districts={layout.districts.filter((d) => d.islandId === island.id)}
            palette={palette}
            accent={islandAccent(island.kind, island.name)}
            dimmed={focusActive}
          />
          <Decor island={island} palette={palette} opacity={focusActive ? 0.2 : 1} />
        </group>
      ))}

      {/* Street dressing and decorative props come from the world library, so every world brings its own. */}
      {library?.fill && <FillField library={library} layout={layout} opacity={sceneryOpacity} />}
      {library?.streets && (
        <StreetField districts={layout.districts} streets={library.streets} opacity={streetOpacity} />
      )}
      {library?.props && library.props.length > 0 && (
        <PropField
          library={library}
          props={library.props}
          districts={layout.districts}
          lots={layout.lots}
          opacity={sceneryOpacity}
        />
      )}
      {library?.ambient && (
        <AmbientField
          library={library}
          districts={layout.districts}
          lots={layout.lots}
          lightingPreset={lightingPreset}
          reducedMotion={reducedMotion}
          opacity={sceneryOpacity}
        />
      )}

      {placed.map((p) => {
        const state = highlights.states.get(p.id) ?? 'none';
        const change = changeTints.get(p.id);
        const tint = change ? CHANGE_COLOR[change] : undefined;
        // Hovered and selected resources are always named. Everything else follows the Labels button, which names
        // only what is in focus (linked to the selection, or tinted by the Changes view) while there is a focus.
        const labelVisible = shouldShowResourceLabel(
          state,
          p.id,
          hoveredId,
          showLabels,
          Boolean(change),
          labelFocus,
        );
        return (
          <group key={p.id}>
            {p.model ? (
              <Suspense
                fallback={
                  <Landmark
                    id={p.id}
                    kind={p.kind}
                    x={p.x}
                    y={PAD_TOP}
                    z={p.z}
                    look={p.look}
                    state={state}
                    tint={tint}
                    tintGlow={changeGlow}
                    hovered={p.id === hoveredId}
                    reducedMotion={reducedMotion}
                    onSelect={onSelect}
                    onHover={onHover}
                  />
                }
              >
                <GltfLandmark
                  id={p.id}
                  url={p.model.url}
                  scale={p.model.scale}
                  yOffset={p.model.yOffset}
                  x={p.x}
                  y={PAD_TOP}
                  z={p.z}
                  state={state}
                  tint={tint}
                  tintGlow={changeGlow}
                  hovered={p.id === hoveredId}
                  reducedMotion={reducedMotion}
                  onSelect={onSelect}
                  onHover={onHover}
                />
              </Suspense>
            ) : (
              <Landmark
                id={p.id}
                kind={p.kind}
                x={p.x}
                y={PAD_TOP}
                z={p.z}
                look={p.look}
                state={state}
                tint={tint}
                tintGlow={changeGlow}
                hovered={p.id === hoveredId}
                reducedMotion={reducedMotion}
                onSelect={onSelect}
                onHover={onHover}
              />
            )}
            {(state === 'dependency' || state === 'peer') && (
              <RelationshipHalo x={p.x} z={p.z} state={state} reducedMotion={reducedMotion} />
            )}
            <ResourceLabel
              x={p.x}
              y={topOf(p.id) + 0.85}
              z={p.z}
              type={p.label}
              name={p.name}
              state={state}
              change={change}
              visible={labelVisible}
              priority={isPriorityLabel(state, p.id, hoveredId)}
              showLayer={showLabels}
            />
          </group>
        );
      })}

      {selected && (
        <Beacon x={selected.x} z={selected.z} top={topOf(selected.id)} reducedMotion={reducedMotion} />
      )}
      {highlights.links.map((link) => {
        const a = positionOf.get(link.from);
        const b = positionOf.get(link.to);
        if (!a || !b) return null;
        const start: [number, number, number] = [a.x, topOf(a.id) * 0.6, a.z];
        const end: [number, number, number] = [b.x, topOf(b.id) * 0.6, b.z];
        const span = Math.hypot(a.x - b.x, a.z - b.z);
        const mid: [number, number, number] = [
          (a.x + b.x) / 2,
          Math.max(start[1], end[1]) + 1.5 + span * 0.18,
          (a.z + b.z) / 2,
        ];
        const color = LINK_COLOR[link.kind];
        return (
          <group key={`${link.kind}:${link.from}>${link.to}`}>
            {/* Wide, faint under-stroke reads as bloom without a post-processing pass. */}
            <QuadraticBezierLine
              start={start}
              end={end}
              mid={mid}
              color={color}
              lineWidth={link.kind === 'dependency' ? 8 : 6}
              transparent
              opacity={link.kind === 'dependency' ? 0.2 : 0.13}
              depthWrite={false}
            />
            <QuadraticBezierLine
              start={start}
              end={end}
              mid={mid}
              color={color}
              lineWidth={link.kind === 'dependency' ? 2.8 : 1.8}
              transparent
              opacity={link.kind === 'dependency' ? 1 : 0.78}
              dashed={link.kind === 'peer'}
              dashScale={link.kind === 'peer' ? 2 : 1}
              dashSize={link.kind === 'peer' ? 0.65 : 1}
              gapSize={link.kind === 'peer' ? 0.42 : 1}
              depthWrite={false}
            />
          </group>
        );
      })}

      <CameraRig
        layoutKey={layoutKey}
        radius={radius}
        focus={focus}
        fitNonce={fitNonce}
        reducedMotion={reducedMotion}
        insets={insets}
      />
    </>
  );
}
