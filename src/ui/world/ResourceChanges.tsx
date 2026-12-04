import type { ReactElement } from 'react';
import { CHANGE_SYMBOL, changeKindOf, type ChangeKind } from '@/engine/graph/changes';
import type { CloudResource } from '@/engine/graph/types';
import type { FieldChange, ResourceChange } from '@/engine/terraform/types';

const TITLE: Record<ChangeKind, string> = {
  create: 'Create',
  update: 'Update in place',
  delete: 'Destroy',
  replace: 'Replace',
};

/** Terraform's `action_reason` codes in plain words. Unknown codes are shown as they are. */
const REASON: Record<string, string> = {
  replace_because_tainted: 'It is tainted, so Terraform must replace it.',
  replace_because_cannot_update: 'A changed field cannot be updated in place.',
  replace_by_request: 'Replacement was requested with -replace.',
  replace_by_triggers: 'A replace_triggered_by reference changed.',
  delete_because_no_resource_config: 'Its resource block was removed from the configuration.',
  delete_because_no_module: 'Its module was removed from the configuration.',
  delete_because_wrong_repetition: 'Its instance key no longer matches count or for_each.',
  delete_because_count_index: 'Its index is beyond the configured count.',
  delete_because_each_key: 'Its for_each key was removed from the configuration.',
  delete_because_no_move_target: 'Its moved block has no target.',
};

const SUMMARY: Record<ChangeKind, string> = {
  create: 'Terraform will create this resource.',
  update: 'Terraform will change it without replacing it.',
  delete: 'Terraform will destroy this resource.',
  replace: 'Terraform will destroy it and create a new one.',
};

const NONE = '(none)';
const UNKNOWN = '(known after apply)';

/** A field was added (`+`), removed (`-`) or changed (`~`), like a line of `terraform plan` output. */
function fieldKind(field: FieldChange): 'create' | 'update' | 'delete' {
  if (field.before === undefined) return 'create';
  if (field.after === undefined && !field.unknown) return 'delete';
  return 'update';
}

/** The display text for one field change. Hidden values only ever say that they changed. */
function fieldText(field: FieldChange): { before: string; after: string } | { changed: string } {
  if (field.hidden && field.before !== undefined && field.after !== undefined && !field.unknown) {
    return { changed: field.hidden === 'sensitive' ? 'sensitive value changed' : 'hidden value changed' };
  }
  return { before: field.before ?? NONE, after: field.unknown ? UNKNOWN : (field.after ?? NONE) };
}

function FieldRow({ field }: { field: FieldChange }) {
  const kind = fieldKind(field);
  const text = fieldText(field);
  return (
    <li className="inspector-field">
      <span className="inspector-field__head">
        <span className={`inspector-field__symbol change-text--${kind}`} aria-hidden="true">
          {CHANGE_SYMBOL[kind]}
        </span>
        <code>{field.path}</code>
        {field.forcesReplacement && <span className="inspector-field__forces">forces replacement</span>}
      </span>
      {'changed' in text ? (
        <span className="inspector-field__values inspector-dim">{text.changed}</span>
      ) : (
        <span className="inspector-field__values">
          <span className="inspector-field__before">{text.before}</span>
          <span aria-hidden="true"> → </span>
          <span className="visually-hidden"> to </span>
          <span className={`change-text--${kind}`}>{text.after}</span>
        </span>
      )}
    </li>
  );
}

function titleOf(kind: ChangeKind, change: ResourceChange | undefined): string {
  if (kind !== 'replace') return TITLE[kind];
  return change?.replaceOrder === 'create-first'
    ? 'Replace: create, then destroy'
    : 'Replace: destroy, then create';
}

/**
 * The selected resource's planned change, in the style of `terraform plan`: each changed field with its old and new
 * value. Values Terraform marked sensitive, and secret-looking keys, never appear: only "sensitive value changed".
 */
export function ResourceChanges({ resource }: { resource: CloudResource }): ReactElement {
  const kind = changeKindOf(resource);
  if (!kind) {
    return (
      <section className="inspector-changes" aria-label="Planned change">
        <h4>Planned change</h4>
        <p className="inspector-dim">No change. Terraform leaves this resource as it is.</p>
      </section>
    );
  }
  const change = resource.change;
  const fields = change?.fields ?? [];
  const omitted = change?.omitted ?? 0;
  const edit = kind === 'update' || kind === 'replace';
  const reason = change?.reason;
  // New computed values (IDs, ARNs...) only say "known after apply"; they are grouped so real changes stay on top.
  const later = fields.filter((f) => f.unknown && f.before === undefined);
  const known = fields.filter((f) => !(f.unknown && f.before === undefined));
  return (
    <section className={`inspector-changes is-${kind}`} aria-label="Planned change">
      <h4 className={`change-text--${kind}`}>
        <span className={`change-badge change-badge--${kind}`} aria-hidden="true">
          {CHANGE_SYMBOL[kind]}
        </span>{' '}
        {titleOf(kind, change)}
      </h4>
      <p className="inspector-dim">
        {SUMMARY[kind]} {reason && (REASON[reason] ?? <code>{reason}</code>)}
      </p>
      {fields.length > 0 && (
        <details open={edit} className="inspector-changes__fields">
          <summary>
            {edit ? 'Changed fields' : 'All fields'}{' '}
            <span className="inspector-dim">{fields.length + omitted}</span>
          </summary>
          <ul>
            {known.map((field, i) => (
              <FieldRow key={`${i}:${field.path}`} field={field} />
            ))}
          </ul>
          {later.length > 0 && (
            <details className="inspector-changes__later">
              <summary>
                {later.length} new value{later.length === 1 ? '' : 's'} known after apply
              </summary>
              <ul>
                {later.map((field, i) => (
                  <FieldRow key={`${i}:${field.path}`} field={field} />
                ))}
              </ul>
            </details>
          )}
          {omitted > 0 && (
            <p className="inspector-dim">
              {omitted} more field{omitted === 1 ? '' : 's'} not shown.
            </p>
          )}
        </details>
      )}
    </section>
  );
}
