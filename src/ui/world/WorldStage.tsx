import { useEffect, useMemo, useState } from 'react';
import { loadWorldLibrary, type WorldLibrary } from '@/themes/library';
import { useSelection } from '@/app/selection';
import { useSession } from '@/app/store';
import { CHANGE_KINDS, changeTints as tintsFor, type ChangeKind } from '@/engine/graph/changes';
import { computeHighlights, NO_HIGHLIGHTS } from '@/engine/graph/highlight';
import { layoutGraph } from '@/engine/layout/layout';
import { mapConnections } from '@/engine/places';
import { planAmbientActors } from '@/themes/kits/ambient/ambientPlan';
import { assignFill, planFill } from '@/themes/kits/fill/fillPlan';
import type { ScenePalette } from '@/engine/render/palette';
import { WorldCanvas } from '@/engine/render/WorldCanvas';
import { WorldScene } from '@/engine/render/WorldScene';
import { GlobeScene } from '@/themes/kits/globe/GlobeScene';
import { SkyDome } from '@/themes/kits/sky/SkyDome';
import { fitDistance } from '@/engine/render/cameraView';
import { insetsFor, usePanelLayout } from './panelLayout';

/** Loading fallbacks. The real palettes live in public/worlds/<id>/library.json (`scene`, `nightScene`). */
const PALETTES: Record<string, ScenePalette> = {
  'modern-city': {
    background: '#bfe6fb',
    ground: '#7bc043',
    earth: '#c8794a',
    base: '#d8c3a5',
    roof: '#cfd3dc',
    accent: '#f3a6c8',
    glow: '#ffd479',
    skyLight: '#d9f1ff',
    groundLight: '#8a7a5a',
    keyLight: '#fff1d6',
    keyIntensity: 2.4,
    fillIntensity: 0.85,
    decor: 'blossom',
  },
  'haunted-world': {
    background: '#7a7596',
    ground: '#7a7596',
    earth: '#463e60',
    base: '#5b5f78',
    roof: '#2f3d7d',
    accent: '#ff8a2b',
    glow: '#ffb454',
    skyLight: '#7686e0',
    groundLight: '#3e3466',
    keyLight: '#a9b9ff',
    keyIntensity: 2.3,
    fillIntensity: 1.05,
    decor: 'pine',
    fog: 0.9,
    changeGlow: 0.08,
  },
  'aws-icons': {
    background: '#18233d',
    ground: '#3d4b66',
    earth: '#1a2332',
    base: '#2a3547',
    roof: '#232f3e',
    accent: '#ff9900',
    glow: '#ff9900',
    skyLight: '#a9bfe6',
    groundLight: '#222c3d',
    keyLight: '#fff6e5',
    keyIntensity: 2.4,
    fillIntensity: 1.1,
    decor: 'none',
    fog: 0.6,
    changeGlow: 0.08,
  },
};

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
  );
}

/** Lazily loaded so three.js stays out of the menu bundle. Connects the stores to the shared scene. */
export default function WorldStage({ themeId, view }: { themeId: string; view: 'orbit' | 'diorama' }) {
  const graph = useSession((s) => s.graph);
  const lightingPreset = useSession((s) => s.lightingPreset);
  const selectedId = useSelection((s) => s.selectedId);
  const hoveredId = useSelection((s) => s.hoveredId);
  const selectedType = useSelection((s) => s.selectedType);
  const changeFilter = useSelection((s) => s.changeFilter);
  const showLabels = useSelection((s) => s.showLabels);
  const focus = useSelection((s) => s.focus);
  const fitNonce = useSelection((s) => s.fitNonce);
  const select = useSelection((s) => s.select);
  const hover = useSelection((s) => s.hover);
  const [reducedMotion] = useState(prefersReducedMotion);
  const [library, setLibrary] = useState<WorldLibrary | null>(null);
  const inspectorWidth = usePanelLayout((s) => s.inspectorWidth);
  const legendCollapsed = usePanelLayout((s) => s.legendCollapsed);
  const inspectorCollapsed = usePanelLayout((s) => s.inspectorCollapsed);
  const insets = insetsFor({ inspectorWidth, legendCollapsed, inspectorCollapsed }, window.innerWidth);

  useEffect(() => {
    let cancelled = false;
    void loadWorldLibrary(themeId).then((next) => {
      if (!cancelled) setLibrary(next);
    });
    return () => {
      cancelled = true;
    };
  }, [themeId]);

  const activeLibrary = library?.id === themeId ? library : null;
  const libraryStatus = activeLibrary ? 'loaded' : 'loading';
  // Each world library owns its palettes. The fallbacks only show while library.json loads.
  const palette: ScenePalette =
    (lightingPreset === 'night' ? activeLibrary?.nightScene : undefined) ??
    activeLibrary?.scene ??
    PALETTES[themeId] ??
    PALETTES['modern-city']!;

  const sky =
    lightingPreset === 'night' ? (activeLibrary?.nightSky ?? activeLibrary?.sky) : activeLibrary?.sky;

  // The layout depends on the graph only, never on the theme (themes must not change the infrastructure).
  const layout = useMemo(() => layoutGraph(graph ?? { resources: [], regions: [] }), [graph]);
  const mapLinkCount = useMemo(() => (graph ? mapConnections(graph).length : 0), [graph]);
  const fillCount = useMemo(() => {
    const fill = activeLibrary?.fill;
    return fill
      ? assignFill(planFill(layout, fill.path?.width).spots, fill).reduce((n, a) => n + a.spots.length, 0)
      : 0;
  }, [activeLibrary?.fill, layout]);
  const ambientActorCount = useMemo(() => {
    const actors = activeLibrary?.ambient?.actors;
    return actors
      ? planAmbientActors(layout.districts, actors, lightingPreset, layout.lots).reduce(
          (count, group) => count + group.routes.length,
          0,
        )
      : 0;
  }, [activeLibrary?.ambient?.actors, layout.districts, layout.lots, lightingPreset]);
  const highlights = useMemo(
    () =>
      graph ? computeHighlights(graph, selectedId, hoveredId, selectedType, changeFilter) : NO_HIGHLIGHTS,
    [graph, selectedId, hoveredId, selectedType, changeFilter],
  );
  const changeTints = useMemo(
    () => (graph ? tintsFor(graph, changeFilter) : new Map<string, ChangeKind>()),
    [graph, changeFilter],
  );
  const tintCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const kind of changeTints.values()) counts[kind] = (counts[kind] ?? 0) + 1;
    return CHANGE_KINDS.filter((kind) => counts[kind])
      .map((kind) => `${kind}:${counts[kind]}`)
      .join(',');
  }, [changeTints]);
  const selectedKnown = graph?.resources.some((r) => r.id === selectedId) ?? false;
  const highlightCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const state of highlights.states.values()) counts[state] = (counts[state] ?? 0) + 1;
    return Object.entries(counts)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}:${v}`)
      .join(',');
  }, [highlights]);

  useEffect(() => () => void (document.body.style.cursor = ''), []);

  return (
    <WorldCanvas
      themeId={themeId}
      background={view === 'orbit' ? (activeLibrary?.globe?.space ?? palette.background) : palette.background}
      maxDistance={view === 'orbit' ? 50 : fitDistance(layout.bounds.radius) * 1.8}
      onMissed={() => select(null)}
      dataAttrs={{
        'data-library': libraryStatus,
        'data-sky': view === 'diorama' && sky ? (lightingPreset === 'night' ? 'night' : 'world') : 'none',
        'data-view': view,
        'data-region-pins': view === 'orbit' ? String(graph?.regions.length ?? 0) : '0',
        'data-map-links': view === 'orbit' ? String(mapLinkCount) : '0',
        'data-az-pins':
          view === 'orbit' ? String(graph?.regions.reduce((n, r) => n + r.azs.length, 0) ?? 0) : '0',
        'data-selected': selectedKnown ? (selectedId ?? '') : '',
        'data-hovered': hoveredId ?? '',
        'data-hover-scale': hoveredId ? '1.18' : '1',
        'data-highlights': highlightCounts,
        'data-landmarks': String(layout.lots.length),
        'data-islands': String(layout.islands.length),
        'data-fill-items': String(fillCount),
        'data-ambient-actors': view === 'diorama' ? String(ambientActorCount) : '0',
        'data-connection-links': String(highlights.links.length),
        'data-focus-mode': selectedKnown || selectedType ? 'true' : 'false',
        'data-change-filter': changeFilter,
        'data-change-tints': view === 'diorama' ? tintCounts : '',
      }}
    >
      {view === 'orbit' && graph && activeLibrary?.globe ? (
        <GlobeScene graph={graph} library={activeLibrary} selectedId={selectedKnown ? selectedId : null} />
      ) : (
        <>
          {sky && <SkyDome sky={sky} worldRadius={layout.bounds.radius} reducedMotion={reducedMotion} />}
          <WorldScene
            graph={graph}
            library={activeLibrary}
            layout={layout}
            palette={palette}
            highlights={highlights}
            changeTints={changeTints}
            changeFocus={changeFilter !== 'off'}
            selectedId={selectedKnown ? selectedId : null}
            hoveredId={hoveredId}
            showLabels={showLabels}
            focusId={focus?.id ?? null}
            focusNonce={focus?.nonce ?? 0}
            fitNonce={fitNonce}
            reducedMotion={reducedMotion}
            lightingPreset={lightingPreset}
            insets={insets}
            onSelect={select}
            onHover={hover}
          />
        </>
      )}
    </WorldCanvas>
  );
}
