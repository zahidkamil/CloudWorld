import { useMemo, type ReactElement } from 'react';
import { useSelection } from '@/app/selection';
import {
  CHANGE_KINDS,
  CHANGE_LABEL,
  CHANGE_SYMBOL,
  countChanges,
  type ChangeFilter,
} from '@/engine/graph/changes';
import type { InfrastructureGraph } from '@/engine/graph/types';

const FILTERS: readonly ChangeFilter[] = ['off', 'all', ...CHANGE_KINDS];
const isFilter = (value: string): value is ChangeFilter => (FILTERS as readonly string[]).includes(value);

/**
 * HUD dropdown for the Changes view. Each choice tints the matching resources in the world and colours them in the
 * legend and inspector; `Changes: off` restores the normal world. A native select keeps keyboard and screen-reader
 * behaviour the same in every browser.
 */
export function ChangeFilterSelect({ graph }: { graph: InfrastructureGraph | null }): ReactElement {
  const filter = useSelection((s) => s.changeFilter);
  const setFilter = useSelection((s) => s.setChangeFilter);
  const counts = useMemo(() => countChanges(graph?.resources ?? []), [graph]);
  const empty = counts.total === 0;
  const value = empty ? 'off' : filter;
  return (
    <label className="hud-select hud-changes" data-filter={value}>
      <span className="visually-hidden">Changes</span>
      <select
        aria-label="Changes"
        value={value}
        disabled={empty}
        title={
          empty ? 'This plan changes nothing' : 'Tint what this plan adds, modifies, removes or replaces'
        }
        onChange={(event) => {
          if (isFilter(event.target.value)) setFilter(event.target.value);
        }}
      >
        <option value="off">Changes: off</option>
        <option value="all">All changes ({counts.total})</option>
        {CHANGE_KINDS.map((kind) => (
          <option key={kind} value={kind} disabled={counts[kind] === 0}>
            {CHANGE_SYMBOL[kind]} {CHANGE_LABEL[kind]} ({counts[kind]})
          </option>
        ))}
      </select>
    </label>
  );
}
