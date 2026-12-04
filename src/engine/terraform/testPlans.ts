/** Small hand-written plan fragments for engine tests. */
type Rec = Record<string, unknown>;

export interface TestResource {
  address: string;
  type: string;
  name: string;
  index?: string | number;
  module_address?: string;
  mode?: string;
  actions?: string[];
  /** Defaults to null (a create). */
  before?: Rec | null;
  before_sensitive?: Rec | boolean;
  /** Defaults to `{}`. Pass null for a delete. */
  after?: Rec | null;
  after_sensitive?: Rec | boolean;
  after_unknown?: Rec;
  replace_paths?: (string | number)[][];
  action_reason?: string;
  deposed?: string;
  provider_config_key?: string;
}

export function makePlan(
  resources: TestResource[],
  extra: { configuration?: Rec; variables?: Rec; format_version?: string } = {},
): string {
  return JSON.stringify({
    format_version: extra.format_version ?? '1.2',
    terraform_version: '1.9.0',
    variables: extra.variables ?? {},
    resource_changes: resources.map((r) => ({
      address: r.address,
      mode: r.mode ?? 'managed',
      type: r.type,
      name: r.name,
      index: r.index,
      module_address: r.module_address,
      provider_config_key: r.provider_config_key,
      deposed: r.deposed,
      change: {
        actions: r.actions ?? ['create'],
        before: r.before ?? null,
        after: r.after === undefined ? {} : r.after,
        after_unknown: r.after_unknown ?? {},
        before_sensitive: r.before_sensitive ?? false,
        after_sensitive: r.after_sensitive ?? {},
        replace_paths: r.replace_paths,
      },
      action_reason: r.action_reason,
    })),
    configuration: extra.configuration ?? { root_module: { resources: [] } },
  });
}
