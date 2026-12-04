export type PlanAction = 'create' | 'update' | 'delete' | 'replace' | 'no-op' | 'read';

/** Order of a replacement: Terraform destroys first by default, or creates first with `create_before_destroy`. */
export type ReplaceOrder = 'delete-first' | 'create-first';

/**
 * One changed field of a resource, reduced to display text. Hidden values are never kept: `before` and `after` then
 * only hold a placeholder that says the side had a value.
 */
export interface FieldChange {
  /** e.g. `instance_type`, `tags.Environment`, `ingress[1].from_port`. */
  path: string;
  /** Display text before the change. Undefined when the field had no value. */
  before?: string;
  /** Display text after the change. Undefined when the field will have no value, or when `unknown`. */
  after?: string;
  /** `sensitive`: Terraform marked the value sensitive. `secret`: the key looks like a secret. */
  hidden?: 'sensitive' | 'secret';
  /** The new value is known only after apply. */
  unknown?: boolean;
  /** One of Terraform's `replace_paths`: this field forces the replacement. */
  forcesReplacement?: boolean;
}

/** What a plan does to one resource, as safe display text. Raw plan values never leave the parser. */
export interface ResourceChange {
  /** Set for replacements only. */
  replaceOrder?: ReplaceOrder;
  /** Terraform's `action_reason`, e.g. `replace_because_cannot_update`. */
  reason?: string;
  /** Updates and replacements list the fields that differ; creates and deletes list every field with a value. */
  fields: FieldChange[];
  /** Fields left out because of the per-resource cap. */
  omitted: number;
}

/** A managed resource instance from a plan, with sensitive values already removed. */
export interface PlanResource {
  address: string;
  type: string;
  name: string;
  /** e.g. `module.network_east`. */
  module?: string;
  index?: string | number;
  action: PlanAction;
  providerConfigKey?: string;
  /** Sanitized planned values. Never persisted or logged. */
  values: Record<string, unknown>;
  /** Field-level change for create, update, delete and replace. Absent for no-op and state-only input. */
  change?: ResourceChange;
}

export interface ConfigExpression {
  references: string[];
  constant?: unknown;
}

/** Configuration for one resource block (not one instance), keyed by its module-qualified base address. */
export interface ConfigResource {
  base: string;
  modulePath: string;
  /** Flattened expressions: field name -> expression. */
  expressions: { field: string; references: string[] }[];
}

export interface ConfigModule {
  /** `module.a.module.b`, empty for root. */
  path: string;
  /** Output name -> references in its expression. */
  outputs: Record<string, string[]>;
  /** Module input name -> references in the parent's call expression. */
  inputs: Record<string, string[]>;
}

export interface ProviderConfig {
  region?: string;
  regionVariable?: string;
}

export interface ParsedPlan {
  terraformVersion?: string;
  resources: PlanResource[];
  configResources: ConfigResource[];
  modules: ConfigModule[];
  providers: Record<string, ProviderConfig>;
  /** Root variable values. Sensitive variables are omitted. */
  variables: Record<string, string | number | boolean>;
  warnings: string[];
}

export type ParseResult = { ok: true; plan: ParsedPlan } | { ok: false; error: string };

export const MAX_PLAN_BYTES = 15 * 1024 * 1024;
export const PERFORMANCE_WARNING_RESOURCES = 600;
