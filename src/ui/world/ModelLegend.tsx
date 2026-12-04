import { useEffect, useMemo, useState, type ReactElement } from 'react';
import { useSelection } from '@/app/selection';
import {
  CHANGE_LABEL,
  CHANGE_SYMBOL,
  visibleChangeCounts,
  type ChangeFilter,
  type ChangeKind,
} from '@/engine/graph/changes';
import type { InfrastructureGraph } from '@/engine/graph/types';
import { groupByType } from '@/engine/graph/typeGroups';
import { usePanelLayout } from './panelLayout';
import {
  loadWorldLibrary,
  resolveLibraryModel,
  type LibraryModel,
  type WorldLibrary,
} from '@/themes/library';
import './model-legend.css';

export interface ModelLegendType {
  type: string;
  label: string;
  count: number;
  models: (LibraryModel & { url: string; thumbnail: string })[];
  /** Changes of this type that the Changes view shows, in Terraform order. Empty when the view is off. */
  changes: { kind: ChangeKind; count: number }[];
}

export interface ModelLegendCategory {
  label: string;
  count: number;
  types: ModelLegendType[];
}

const thumbnailUrl = (library: WorldLibrary, file: string) => {
  const base = file.replace(/^models\//, '').replace(/\.glb$/, '');
  return `${import.meta.env.BASE_URL}worlds/${library.id}/legend/${base}.webp`;
};

/**
 * Pure legend data: one row per Terraform type, and one thumbnail per distinct resolved model (EC2 may show several
 * tiers). With a change filter, each row also counts the changes of that type the filter shows.
 */
export function modelLegendData(
  graph: Pick<InfrastructureGraph, 'resources'>,
  library: WorldLibrary,
  changeFilter: ChangeFilter = 'off',
): ModelLegendCategory[] {
  return groupByType(graph).map((category) => ({
    label: category.label,
    count: category.count,
    types: category.types.map((type) => {
      const byFile = new Map<string, LibraryModel & { url: string; thumbnail: string }>();
      for (const resource of type.resources) {
        const model = resolveLibraryModel(library, resource.type, resource.family, resource.attributes);
        if (model && !byFile.has(model.file))
          byFile.set(model.file, { ...model, thumbnail: thumbnailUrl(library, model.file) });
      }
      return {
        type: type.type,
        label: type.label,
        count: type.resources.length,
        models: [...byFile.values()],
        changes: visibleChangeCounts(type.resources, changeFilter),
      };
    }),
  }));
}

/** Left-side visual key: these thumbnails (and the neon plinth) are the selectable AWS landmarks. */
export function ModelLegend({
  graph,
  themeId,
}: {
  graph: InfrastructureGraph | null;
  themeId: string;
}): ReactElement | null {
  const [library, setLibrary] = useState<WorldLibrary | null>(null);
  const selectedType = useSelection((s) => s.selectedType);
  const selectType = useSelection((s) => s.selectType);
  const changeFilter = useSelection((s) => s.changeFilter);
  useEffect(() => {
    let cancelled = false;
    void loadWorldLibrary(themeId).then((next) => !cancelled && setLibrary(next));
    return () => {
      cancelled = true;
    };
  }, [themeId]);
  const data = useMemo(
    () => (graph && library?.id === themeId ? modelLegendData(graph, library, changeFilter) : []),
    [graph, library, themeId, changeFilter],
  );
  const changesOn = changeFilter !== 'off';
  const collapsed = usePanelLayout((s) => s.legendCollapsed);
  const toggle = usePanelLayout((s) => s.toggleLegend);
  if (!graph || !library || data.length === 0) return null;
  if (collapsed) {
    return (
      <button
        type="button"
        className="panel-tab panel-tab--left"
        aria-expanded="false"
        aria-label="Expand the left panel"
        title="Show the model legend"
        onClick={toggle}
      >
        <span aria-hidden="true">›</span> Model legend
      </button>
    );
  }
  return (
    <aside className="model-legend" aria-label="AWS model legend">
      <header>
        <button
          type="button"
          className="panel-collapse"
          aria-expanded="true"
          aria-label="Collapse the left panel"
          title="Hide the model legend"
          onClick={toggle}
        >
          <span aria-hidden="true">‹</span>
        </button>
        <span className="model-legend__kicker">Selectable resources</span>
        <h3>Model legend</h3>
        <p>
          AWS resources use these silhouettes and a <strong>glowing octagonal base</strong>. Scenery has no
          base.
        </p>
      </header>
      <div className="model-legend__scroll">
        {data.map((category) => (
          <details
            key={category.label}
            open={category.label === 'Compute' || category.label === 'Networking'}
          >
            <summary>
              {category.label} <span>{category.count}</span>
            </summary>
            <ul>
              {category.types.map((type) => {
                // With the Changes view on, a type whose changes are all one kind takes that colour.
                const single = type.changes.length === 1 ? type.changes[0]!.kind : null;
                const classes = [
                  selectedType === type.type ? 'is-active' : '',
                  changesOn && type.changes.length === 0 ? 'is-unchanged' : '',
                ].filter(Boolean);
                return (
                  <li key={type.type}>
                    <button
                      type="button"
                      className={classes.join(' ')}
                      aria-pressed={selectedType === type.type}
                      title={`Highlight every ${type.label}`}
                      onClick={() => selectType(selectedType === type.type ? null : type.type)}
                    >
                      <span className="model-legend__thumbs" aria-hidden="true">
                        {type.models.slice(0, 4).map((model) => (
                          <img key={model.file} src={model.thumbnail} alt="" loading="lazy" />
                        ))}
                      </span>
                      <span className="model-legend__copy">
                        <strong className={single ? `change-text--${single}` : undefined}>
                          {type.label}
                        </strong>
                        <small>
                          {type.count} {type.count === 1 ? 'resource' : 'resources'}
                          {type.models.length > 1 ? ` · ${type.models.length} sizes` : ''}
                        </small>
                        {type.changes.length > 0 && (
                          <span className="model-legend__changes">
                            {type.changes.map(({ kind, count }) => (
                              <span key={kind} className={`change-text--${kind}`}>
                                <span aria-hidden="true">
                                  {CHANGE_SYMBOL[kind]}
                                  {count}
                                </span>
                                <span className="visually-hidden">
                                  {count} {CHANGE_LABEL[kind].toLowerCase()}
                                </span>
                              </span>
                            ))}
                          </span>
                        )}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </details>
        ))}
      </div>
    </aside>
  );
}
