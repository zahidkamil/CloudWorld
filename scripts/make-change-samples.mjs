// Development-only. Builds the bundled "changes" plans from the two original samples, without running Terraform.
//
// Usage: node scripts/make-change-samples.mjs
//
// The original samples were made by `terraform show -json` and only create resources. This script treats them as
// already deployed: every resource becomes a no-op whose before and after values match, with plausible IDs and ARNs.
// It then applies the short edit lists below, so each plan has Terraform's `+` create, `~` update, `-` destroy and
// `-/+` replace actions with before and after values, sensitivity masks, unknown values, replace_paths and
// action_reason, all in the documented JSON plan format. planned_values and prior_state are rebuilt to match.
// Only counts are printed, never plan values.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const ACCOUNT = '123456789012';
const AWS = 'registry.terraform.io/hashicorp/aws';
const TIMESTAMP = '2026-12-03T12:00:00Z';
/** Deliberately fake (and low-entropy, so secret scanners ignore it). Tests check it never reaches the app. */
const FAKE_API_KEY = 'not-a-real-key-not-a-real-key';

const clone = (v) => structuredClone(v);
const hex = (text, n) => createHash('sha256').update(text).digest('hex').slice(0, n);
const sortKeys = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b)));

// ---------------------------------------------------------------- deployed IDs and ARNs

const ID_PREFIX = {
  aws_instance: 'i',
  aws_vpc: 'vpc',
  aws_subnet: 'subnet',
  aws_security_group: 'sg',
  aws_internet_gateway: 'igw',
  aws_route_table: 'rtb',
  aws_route_table_association: 'rtbassoc',
  aws_eip: 'eipalloc',
  aws_nat_gateway: 'nat',
};
/**
 * These types use their name as the ID. The sample leaves their ID out: CloudWorld links resources whose values
 * contain another resource's ID, and these names repeat across services (an IAM role and a security group share one).
 */
const NAME_IDS = new Set([
  'aws_s3_bucket',
  'aws_iam_role',
  'aws_dynamodb_table',
  'aws_lambda_function',
  'aws_db_subnet_group',
]);

function deployedId(rc, v) {
  switch (rc.type) {
    case 'aws_db_instance':
      return `db-${hex(rc.address, 26).toUpperCase()}`;
    case 'aws_sqs_queue':
      return `https://sqs.${v.region}.amazonaws.com/${ACCOUNT}/${v.name}`;
    case 'aws_route53_zone':
      return `Z${hex(rc.address, 20).toUpperCase()}`;
    case 'aws_kms_key': {
      const h = hex(rc.address, 32);
      return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
    }
    case 'aws_lb':
    case 'aws_lb_target_group':
      return deployedArn(rc, v);
    default:
      return `${ID_PREFIX[rc.type] ?? rc.type.slice(4).replaceAll('_', '-')}-0${hex(rc.address, 16)}`;
  }
}

function deployedArn(rc, v) {
  const region = v.region ?? 'us-east-1';
  const h = hex(rc.address, 16);
  switch (rc.type) {
    case 'aws_s3_bucket':
      return `arn:aws:s3:::${v.bucket}`;
    case 'aws_iam_role':
      return `arn:aws:iam::${ACCOUNT}:role/${v.name}`;
    case 'aws_route53_zone':
      return `arn:aws:route53:::hostedzone/${deployedId(rc, v)}`;
    case 'aws_sqs_queue':
      return `arn:aws:sqs:${region}:${ACCOUNT}:${v.name}`;
    case 'aws_lambda_function':
      return `arn:aws:lambda:${region}:${ACCOUNT}:function:${v.function_name}`;
    case 'aws_dynamodb_table':
      return `arn:aws:dynamodb:${region}:${ACCOUNT}:table/${v.name}`;
    case 'aws_kms_key':
      return `arn:aws:kms:${region}:${ACCOUNT}:key/${deployedId(rc, v)}`;
    case 'aws_db_instance':
      return `arn:aws:rds:${region}:${ACCOUNT}:db:${v.identifier}`;
    case 'aws_db_subnet_group':
      return `arn:aws:rds:${region}:${ACCOUNT}:subgrp:${v.name}`;
    case 'aws_lb':
      return `arn:aws:elasticloadbalancing:${region}:${ACCOUNT}:loadbalancer/${v.load_balancer_type === 'network' ? 'net' : 'app'}/${v.name}/${h}`;
    case 'aws_lb_target_group':
      return `arn:aws:elasticloadbalancing:${region}:${ACCOUNT}:targetgroup/${v.name}/${h}`;
    default:
      return `arn:aws:ec2:${region}:${ACCOUNT}:${rc.type.slice(4).replaceAll('_', '-')}/${deployedId(rc, v)}`;
  }
}

function identityOf(template, values) {
  if (!template) return undefined;
  return Object.fromEntries(
    Object.keys(template).map((key) => [key, key === 'account_id' ? ACCOUNT : (values[key] ?? null)]),
  );
}

/** The resource as it would appear in a plan once it exists and nothing about it changes. */
function deployed(rc) {
  const c = rc.change;
  const values = clone(c.after);
  if (c.after_unknown?.id === true && !NAME_IDS.has(rc.type)) values.id = deployedId(rc, values);
  if (c.after_unknown?.arn === true) values.arn = deployedArn(rc, values);
  const identity = identityOf(c.after_identity, values);
  return {
    ...rc,
    change: {
      actions: ['no-op'],
      before: values,
      after: clone(values),
      after_unknown: {},
      before_sensitive: clone(c.after_sensitive),
      after_sensitive: clone(c.after_sensitive),
      ...(identity ? { before_identity: identity, after_identity: clone(identity) } : {}),
    },
  };
}

// ---------------------------------------------------------------- scenarios

const rule = (port) => ({
  cidr_blocks: ['0.0.0.0/0'],
  description: '',
  from_port: port,
  ipv6_cidr_blocks: [],
  prefix_list_ids: [],
  protocol: 'tcp',
  security_groups: [],
  self: false,
  to_port: port,
});
const ruleMask = () => ({
  cidr_blocks: [false],
  ipv6_cidr_blocks: [],
  prefix_list_ids: [],
  security_groups: [],
});
const configRule = (port) => ({
  cidr_blocks: ['0.0.0.0/0'],
  description: null,
  from_port: port,
  ipv6_cidr_blocks: null,
  prefix_list_ids: null,
  protocol: 'tcp',
  security_groups: null,
  self: null,
  to_port: port,
});
const created = (after, afterUnknown, afterSensitive) => ({
  actions: ['create'],
  before: null,
  after,
  after_unknown: afterUnknown,
  before_sensitive: false,
  after_sensitive: afterSensitive,
});
const topic = (name, region) =>
  created(
    {
      application_failure_feedback_role_arn: null,
      content_based_deduplication: false,
      delivery_policy: null,
      display_name: null,
      fifo_topic: false,
      name,
      region,
      tags: null,
    },
    {
      arn: true,
      beginning_archive_time: true,
      id: true,
      kms_master_key_id: true,
      name_prefix: true,
      owner: true,
      policy: true,
      signature_version: true,
      tags_all: true,
      tracing_config: true,
    },
    { tags_all: {} },
  );
const findConfig = (resources, address) => {
  const found = resources.find((r) => r.address === address);
  if (!found) throw new Error(`No configuration for ${address}`);
  return found;
};
const addTag = (key, value) => (c) => {
  c.after.tags = sortKeys({ ...c.after.tags, [key]: value });
  c.after.tags_all = sortKeys({ ...c.after.tags_all, [key]: value });
};

/** The single-AZ app after a release: +2 to add, ~5 to change, -1 to destroy, -/+1 to replace. */
const singleAz = {
  source: 'src/samples/single-az.plan.json',
  out: 'src/samples/single-az-changes.plan.json',
  variables: { api_key: { value: FAKE_API_KEY } },
  update: {
    'aws_instance.app[0]': (c) => void (c.after.instance_type = 't3.small'),
    'aws_instance.app[1]': (c) => void (c.after.instance_type = 't3.small'),
    'aws_security_group.web': (c) => {
      c.after.ingress.push(rule(80));
      c.after_sensitive.ingress.push(ruleMask());
    },
    'aws_sqs_queue.orders': (c) => {
      // The dead-letter queue does not exist yet, so the policy that names its ARN is known only after apply.
      c.before.redrive_policy = '';
      delete c.after.redrive_policy;
      c.after_unknown.redrive_policy = true;
    },
    'aws_lambda_function.processor': (c) => {
      // API_KEY comes from a sensitive variable, so Terraform marks it sensitive in the plan.
      c.after.environment = [{ variables: { API_KEY: FAKE_API_KEY, LOG_LEVEL: 'info' } }];
      c.after_sensitive.environment = [{ variables: { API_KEY: true } }];
    },
  },
  replace: {
    'aws_dynamodb_table.orders': {
      paths: [['name']],
      edit: (c) => void (c.after.name = 'single-az-orders-v2'),
    },
  },
  delete: { 'aws_s3_bucket.assets["reports"]': 'delete_because_each_key' },
  create: (original) => {
    const queue = original('aws_sqs_queue.orders').change;
    return [
      {
        schemaVersion: 0,
        rc: {
          address: 'aws_sns_topic.alerts',
          mode: 'managed',
          type: 'aws_sns_topic',
          name: 'alerts',
          provider_name: AWS,
          change: topic('single-az-alerts', 'us-east-1'),
        },
        config: {
          address: 'aws_sns_topic.alerts',
          mode: 'managed',
          type: 'aws_sns_topic',
          name: 'alerts',
          provider_config_key: 'aws',
          expressions: {
            kms_master_key_id: { references: ['aws_kms_key.data.arn', 'aws_kms_key.data'] },
            name: { constant_value: 'single-az-alerts' },
          },
          schema_version: 0,
        },
      },
      {
        schemaVersion: 0,
        rc: {
          address: 'aws_sqs_queue.orders_dlq',
          mode: 'managed',
          type: 'aws_sqs_queue',
          name: 'orders_dlq',
          provider_name: AWS,
          change: created(
            { ...clone(queue.after), message_retention_seconds: 1209600, name: 'single-az-orders-dlq' },
            clone(queue.after_unknown),
            clone(queue.after_sensitive),
          ),
        },
        config: {
          address: 'aws_sqs_queue.orders_dlq',
          mode: 'managed',
          type: 'aws_sqs_queue',
          name: 'orders_dlq',
          provider_config_key: 'aws',
          expressions: {
            message_retention_seconds: { constant_value: 1209600 },
            name: { constant_value: 'single-az-orders-dlq' },
          },
          schema_version: 0,
        },
      },
    ];
  },
  config: (root) => {
    findConfig(root.resources, 'aws_instance.app').expressions.instance_type = { constant_value: 't3.small' };
    findConfig(root.resources, 'aws_security_group.web').expressions.ingress.constant_value.push(
      configRule(80),
    );
    findConfig(root.resources, 'aws_dynamodb_table.orders').expressions.name = {
      constant_value: 'single-az-orders-v2',
    };
    findConfig(root.resources, 'aws_sqs_queue.orders').expressions.redrive_policy = {
      references: ['aws_sqs_queue.orders_dlq.arn', 'aws_sqs_queue.orders_dlq'],
    };
    findConfig(root.resources, 'aws_lambda_function.processor').expressions.environment = [
      { variables: { references: ['var.api_key'] } },
    ];
    root.variables = {
      ...root.variables,
      api_key: { description: 'Partner API key for the order processor.', sensitive: true },
    };
  },
};

/** The multi-region sample after a release: +3 to add, ~5 to change, -2 to destroy, -/+1 to replace. */
const multiRegion = {
  source: 'src/samples/multi-region.plan.json',
  out: 'src/samples/multi-region-changes.plan.json',
  variables: {},
  update: {
    'aws_instance.web_east[0]': (c) => void (c.after.instance_type = 't3.large'),
    'aws_security_group.web_east': (c) => {
      // Close public SSH and keep only the HTTPS rule.
      const keep = c.after.ingress.map((r, i) => [r, i]).filter(([r]) => r.from_port !== 22);
      c.after.ingress = keep.map(([r]) => r);
      c.after_sensitive.ingress = keep.map(([, i]) => c.after_sensitive.ingress[i]);
    },
    'aws_db_instance.east': (c) => void (c.after.allocated_storage = 50),
    'module.network_east.aws_vpc.this': addTag('CostCenter', 'platform'),
    'module.network_west.aws_vpc.this': addTag('CostCenter', 'platform'),
  },
  replace: {
    'aws_instance.web_west[1]': {
      paths: [['ami']],
      edit: (c) => void (c.after.ami = 'ami-0fedcba9876543210'),
    },
  },
  delete: {
    'aws_s3_bucket.assets["logs"]': 'delete_because_each_key',
    'aws_sqs_queue.jobs': 'delete_because_no_resource_config',
  },
  create: (original) => {
    const bucket = original('aws_s3_bucket.assets["assets"]').change;
    return [
      {
        schemaVersion: 0,
        rc: {
          address: 'aws_sns_topic.alerts',
          mode: 'managed',
          type: 'aws_sns_topic',
          name: 'alerts',
          provider_name: AWS,
          change: topic('cloudworld-alerts', 'us-east-1'),
        },
        config: {
          address: 'aws_sns_topic.alerts',
          mode: 'managed',
          type: 'aws_sns_topic',
          name: 'alerts',
          provider_config_key: 'aws',
          expressions: { name: { constant_value: 'cloudworld-alerts' } },
          schema_version: 0,
        },
      },
      {
        schemaVersion: 1,
        rc: {
          address: 'aws_cloudwatch_metric_alarm.db_cpu',
          mode: 'managed',
          type: 'aws_cloudwatch_metric_alarm',
          name: 'db_cpu',
          provider_name: AWS,
          change: created(
            {
              actions_enabled: true,
              alarm_description: 'Orders database CPU above 80% for 10 minutes',
              alarm_name: 'orders-east-cpu',
              comparison_operator: 'GreaterThanThreshold',
              datapoints_to_alarm: null,
              dimensions: { DBInstanceIdentifier: 'orders-east' },
              evaluation_periods: 2,
              extended_statistic: null,
              insufficient_data_actions: null,
              metric_name: 'CPUUtilization',
              metric_query: [],
              namespace: 'AWS/RDS',
              ok_actions: null,
              period: 300,
              region: 'us-east-1',
              statistic: 'Average',
              tags: null,
              threshold: 80,
              threshold_metric_id: null,
              treat_missing_data: 'missing',
              unit: null,
            },
            {
              alarm_actions: true,
              arn: true,
              dimensions: {},
              evaluate_low_sample_count_percentiles: true,
              id: true,
              metric_query: [],
              tags_all: true,
            },
            { alarm_actions: [], dimensions: {}, metric_query: [], tags_all: {} },
          ),
        },
        config: {
          address: 'aws_cloudwatch_metric_alarm.db_cpu',
          mode: 'managed',
          type: 'aws_cloudwatch_metric_alarm',
          name: 'db_cpu',
          provider_config_key: 'aws',
          expressions: {
            alarm_actions: { references: ['aws_sns_topic.alerts.arn', 'aws_sns_topic.alerts'] },
            alarm_description: { constant_value: 'Orders database CPU above 80% for 10 minutes' },
            alarm_name: { constant_value: 'orders-east-cpu' },
            comparison_operator: { constant_value: 'GreaterThanThreshold' },
            dimensions: { references: ['aws_db_instance.east.identifier', 'aws_db_instance.east'] },
            evaluation_periods: { constant_value: 2 },
            metric_name: { constant_value: 'CPUUtilization' },
            namespace: { constant_value: 'AWS/RDS' },
            period: { constant_value: 300 },
            statistic: { constant_value: 'Average' },
            threshold: { constant_value: 80 },
          },
          schema_version: 1,
        },
      },
      {
        schemaVersion: 0,
        rc: {
          address: 'aws_s3_bucket.assets_west',
          mode: 'managed',
          type: 'aws_s3_bucket',
          name: 'assets_west',
          provider_name: AWS,
          change: created(
            { ...clone(bucket.after), bucket: 'cloudworld-assets-west', region: 'us-west-2' },
            clone(bucket.after_unknown),
            clone(bucket.after_sensitive),
          ),
        },
        config: {
          address: 'aws_s3_bucket.assets_west',
          mode: 'managed',
          type: 'aws_s3_bucket',
          name: 'assets_west',
          provider_config_key: 'aws.west',
          expressions: { bucket: { constant_value: 'cloudworld-assets-west' } },
          schema_version: 0,
        },
      },
    ];
  },
  config: (root) => {
    const sg = findConfig(root.resources, 'aws_security_group.web_east').expressions.ingress;
    sg.constant_value = sg.constant_value.filter((r) => r.from_port !== 22);
    findConfig(root.resources, 'aws_db_instance.east').expressions.allocated_storage = { constant_value: 50 };
    // web_west[1] moves to the next AMI: `ami = count.index == 1 ? local.ami_next : local.ami`.
    findConfig(root.resources, 'aws_instance.web_west').expressions.ami = {
      references: ['count.index', 'local.ami_next', 'local.ami'],
    };
    root.resources = root.resources.filter((r) => r.address !== 'aws_sqs_queue.jobs');
  },
};

// ---------------------------------------------------------------- build

function walkValues(module, out = []) {
  for (const r of module?.resources ?? []) out.push(r);
  for (const child of module?.child_modules ?? []) walkValues(child, out);
  return out;
}

/** Groups value entries into a root module plus one child module per `module_address` (the samples nest one level). */
function moduleTree(entries) {
  const root = { resources: [] };
  const children = new Map();
  for (const { module, entry } of entries) {
    if (!module) {
      root.resources.push(entry);
      continue;
    }
    if (!children.has(module)) children.set(module, { address: module, resources: [] });
    children.get(module).resources.push(entry);
  }
  if (children.size > 0)
    root.child_modules = [...children.values()].sort((a, b) => a.address.localeCompare(b.address));
  return root;
}

function kindOf(actions) {
  const list = actions.join(',');
  if (list === 'delete,create' || list === 'create,delete') return 'replace';
  return list;
}

function build(scenario) {
  const source = JSON.parse(readFileSync(scenario.source, 'utf8'));
  const originals = new Map(source.resource_changes.map((rc) => [rc.address, rc]));
  const original = (address) => {
    const rc = originals.get(address);
    if (!rc) throw new Error(`No resource ${address} in ${scenario.source}`);
    return rc;
  };
  const changes = new Map(source.resource_changes.map((rc) => [rc.address, deployed(rc)]));
  const get = (address) => {
    original(address);
    return changes.get(address);
  };

  for (const [address, edit] of Object.entries(scenario.update)) {
    const rc = get(address);
    rc.change.actions = ['update'];
    edit(rc.change);
  }
  for (const [address, { paths, edit }] of Object.entries(scenario.replace)) {
    const rc = get(address);
    const c = rc.change;
    const createdChange = original(address).change;
    c.actions = ['delete', 'create'];
    // The replacement is a new object, so its computed values are only known after apply.
    c.after_unknown = clone(createdChange.after_unknown);
    for (const [key, unknown] of Object.entries(c.after_unknown)) if (unknown === true) delete c.after[key];
    if (createdChange.after_identity) c.after_identity = clone(createdChange.after_identity);
    edit(c);
    c.replace_paths = paths;
    rc.action_reason = 'replace_because_cannot_update';
  }
  for (const [address, reason] of Object.entries(scenario.delete)) {
    const rc = get(address);
    const c = rc.change;
    c.actions = ['delete'];
    c.after = null;
    c.after_unknown = {};
    c.after_sensitive = false;
    delete c.after_identity;
    rc.action_reason = reason;
  }

  const configuration = clone(source.configuration);
  const schemaVersion = new Map(walkValues(source.planned_values.root_module).map((r) => [r.address, r]));
  for (const { rc, config, schemaVersion: version } of scenario.create(original)) {
    if (changes.has(rc.address)) throw new Error(`${rc.address} already exists`);
    changes.set(rc.address, rc);
    configuration.root_module.resources.push(config);
    schemaVersion.set(rc.address, { schema_version: version });
  }
  scenario.config(configuration.root_module);
  configuration.root_module.resources.sort((a, b) => a.address.localeCompare(b.address));

  const resourceChanges = [...changes.values()].sort((a, b) => a.address.localeCompare(b.address));
  const entry = (rc, values, sensitive, identity) => {
    const base = schemaVersion.get(rc.address);
    return {
      module: rc.module_address,
      entry: {
        address: rc.address,
        mode: rc.mode,
        type: rc.type,
        name: rc.name,
        ...(rc.index !== undefined ? { index: rc.index } : {}),
        provider_name: rc.provider_name,
        schema_version: base?.schema_version ?? 0,
        values,
        sensitive_values: sensitive === false ? {} : sensitive,
        ...(identity && base?.identity_schema_version !== undefined
          ? { identity_schema_version: base.identity_schema_version, identity }
          : {}),
      },
    };
  };
  const planned = resourceChanges
    .filter((rc) => rc.change.after !== null)
    .map((rc) => entry(rc, rc.change.after, rc.change.after_sensitive, rc.change.after_identity));
  const prior = resourceChanges
    .filter((rc) => rc.change.before !== null)
    .map((rc) => entry(rc, rc.change.before, rc.change.before_sensitive, rc.change.before_identity));
  const variables = { ...source.variables, ...scenario.variables };

  const plan = {
    format_version: source.format_version,
    terraform_version: source.terraform_version,
    ...(Object.keys(variables).length > 0 ? { variables } : {}),
    planned_values: { root_module: moduleTree(planned) },
    resource_changes: resourceChanges,
    prior_state: {
      format_version: '1.0',
      terraform_version: source.terraform_version,
      values: { root_module: moduleTree(prior) },
    },
    configuration,
    relevant_attributes: source.relevant_attributes,
    timestamp: TIMESTAMP,
    applyable: true,
    complete: true,
    errored: false,
  };
  writeFileSync(scenario.out, JSON.stringify(plan));

  const count = (kind) => resourceChanges.filter((rc) => kindOf(rc.change.actions) === kind).length;
  process.stdout.write(
    `${scenario.out}: +${count('create')} ~${count('update')} -${count('delete')} -/+${count('replace')}, ` +
      `${count('no-op')} unchanged\n`,
  );
}

build(singleAz);
build(multiRegion);
