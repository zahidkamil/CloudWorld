import { Suspense, useMemo, type ReactElement } from 'react';
import type { WorldLayout } from '@/engine/layout/types';
import { libraryAssetUrl, type WorldLibrary } from '@/themes/library';
import { PropInstances } from '@/themes/kits/streets/PropField';
import { InstancedBoxes } from '@/themes/kits/streets/StreetField';
import { assignFill, planFill } from './fillPlan';

/** Island tops sit at y = 0 (see Island.tsx). Paths lie just above them and below the district pads. */
const GROUND = 0;
const PATH_TOP = 0.05;

/**
 * Ambient terrain: paths between districts and instanced scenery on the free ground, all from the world library.
 * Decorative only: nothing here is selectable and nothing is placed on a district.
 */
export function FillField({
  library,
  layout,
  opacity = 1,
}: {
  library: WorldLibrary;
  layout: WorldLayout;
  opacity?: number;
}): ReactElement | null {
  const fill = library.fill;
  const plan = useMemo(() => planFill(layout, fill?.path?.width), [layout, fill?.path?.width]);
  const assigned = useMemo(() => (fill ? assignFill(plan.spots, fill) : []), [plan.spots, fill]);
  if (!fill) return null;
  return (
    <group>
      {fill.path && (
        <InstancedBoxes
          items={plan.paths}
          y={PATH_TOP}
          height={0.05}
          color={fill.path.color}
          roughness={0.95}
          opacity={opacity}
        />
      )}
      {assigned.map(({ item, spots }) => (
        <Suspense key={item.file} fallback={null}>
          <PropInstances
            url={libraryAssetUrl(library, item.file)}
            spots={spots.map((s) => ({ x: s.x, z: s.z, rot: s.rot }))}
            ground={GROUND}
            scale={item.scale}
            opacity={opacity}
          />
        </Suspense>
      ))}
    </group>
  );
}
