import { describe, expect, it } from 'vitest';
import {
  diffChange,
  formatPath,
  MAX_FIELD_CHANGES,
  MAX_VALUE_LENGTH,
  SECRET_TEXT,
  SENSITIVE_TEXT,
} from './diff';
import type { FieldChange } from './types';

const byPath = (fields: FieldChange[]) => Object.fromEntries(fields.map((f) => [f.path, f]));

describe('diffChange', () => {
  it('lists only the fields an update changes', () => {
    const change = diffChange(
      {
        actions: ['update'],
        before: { instance_type: 't3.micro', ami: 'ami-1', tags: { Name: 'web', Env: 'dev' } },
        after: { instance_type: 't3.small', ami: 'ami-1', tags: { Name: 'web', Env: 'prod', Team: 'core' } },
      },
      'update',
    )!;
    expect(change.fields).toEqual([
      { path: 'instance_type', before: 't3.micro', after: 't3.small' },
      { path: 'tags.Env', before: 'dev', after: 'prod' },
      { path: 'tags.Team', after: 'core' },
    ]);
    expect(change.omitted).toBe(0);
    expect(change.replaceOrder).toBeUndefined();
  });

  it('lists every field with a value for creates and deletes, and treats null and empty as no value', () => {
    const created = diffChange(
      { actions: ['create'], before: null, after: { name: 'q', tags: null, rules: [], delay: 0 } },
      'create',
    )!;
    expect(created.fields).toEqual([
      { path: 'delay', after: '0' },
      { path: 'name', after: 'q' },
    ]);
    const deleted = diffChange(
      { actions: ['delete'], before: { bucket: 'logs', force_destroy: false }, after: null },
      'delete',
    )!;
    expect(deleted.fields).toEqual([
      { path: 'bucket', before: 'logs' },
      { path: 'force_destroy', before: 'false' },
    ]);
  });

  it('returns nothing for no-op and read', () => {
    expect(diffChange({ actions: ['no-op'], before: { a: 1 }, after: { a: 1 } }, 'no-op')).toBeUndefined();
    expect(diffChange({ actions: ['read'] }, 'read')).toBeUndefined();
  });

  it('records both replacement orders, the reason and the fields that force it, first', () => {
    const destroyFirst = diffChange(
      {
        actions: ['delete', 'create'],
        before: { id: 'i-1', ami: 'ami-1', tags: { Name: 'a' } },
        after: { ami: 'ami-2', tags: { Name: 'b' } },
        after_unknown: { id: true },
        replace_paths: [['ami']],
      },
      'replace',
      'replace_because_cannot_update',
    )!;
    expect(destroyFirst.replaceOrder).toBe('delete-first');
    expect(destroyFirst.reason).toBe('replace_because_cannot_update');
    expect(destroyFirst.fields[0]).toEqual({
      path: 'ami',
      before: 'ami-1',
      after: 'ami-2',
      forcesReplacement: true,
    });
    expect(byPath(destroyFirst.fields).id).toEqual({ path: 'id', before: 'i-1', unknown: true });
    const createFirst = diffChange({ actions: ['create', 'delete'], before: {}, after: {} }, 'replace')!;
    expect(createFirst.replaceOrder).toBe('create-first');
    expect(createFirst.reason).toBeUndefined();
  });

  it('marks values that are known only after apply, including nested ones', () => {
    const change = diffChange(
      {
        actions: ['update'],
        before: { redrive_policy: '', vpc_config: [{ subnet_ids: ['s-1'] }] },
        after: { vpc_config: [{}] },
        after_unknown: { redrive_policy: true, vpc_config: [{ subnet_ids: true }], arn: true },
      },
      'update',
    )!;
    expect(byPath(change.fields)).toEqual({
      redrive_policy: { path: 'redrive_policy', before: '""', unknown: true },
      'vpc_config[0].subnet_ids': { path: 'vpc_config[0].subnet_ids', before: '["s-1"]', unknown: true },
      arn: { path: 'arn', unknown: true },
    });
    // Known changes come before values that only appear after apply.
    expect(change.fields.at(-1)!.path).toBe('arn');
  });

  it('matches identical list elements, so removing one rule does not shift the others', () => {
    const ssh = { from_port: 22, to_port: 22, cidr_blocks: ['0.0.0.0/0'] };
    const https = { from_port: 443, to_port: 443, cidr_blocks: ['0.0.0.0/0'] };
    const change = diffChange(
      { actions: ['update'], before: { ingress: [ssh, https] }, after: { ingress: [https] } },
      'update',
    )!;
    expect(change.fields).toEqual([
      { path: 'ingress[0].cidr_blocks[0]', before: '0.0.0.0/0' },
      { path: 'ingress[0].from_port', before: '22' },
      { path: 'ingress[0].to_port', before: '22' },
    ]);
    const added = diffChange(
      { actions: ['update'], before: { ingress: [https] }, after: { ingress: [https, ssh] } },
      'update',
    )!;
    expect(added.fields.map((f) => [f.path, f.before, f.after])).toEqual([
      ['ingress[1].cidr_blocks[0]', undefined, '0.0.0.0/0'],
      ['ingress[1].from_port', undefined, '22'],
      ['ingress[1].to_port', undefined, '22'],
    ]);
  });

  it('reports a changed type as one value', () => {
    const change = diffChange(
      { actions: ['update'], before: { policy: 'x' }, after: { policy: { a: 1 } } },
      'update',
    )!;
    expect(change.fields).toEqual([{ path: 'policy', before: 'x', after: '{"a":1}' }]);
  });
});

describe('diffChange secrets', () => {
  const SECRET = 'hunter2-do-not-show';

  it('never keeps a sensitive value, on either side, and says only that it changed', () => {
    const change = diffChange(
      {
        actions: ['update'],
        before: { env: { variables: { API_KEY: 'old-key-value', LEVEL: 'info' } }, plain: 'a' },
        after: { env: { variables: { API_KEY: SECRET, LEVEL: 'debug' } }, plain: 'a' },
        before_sensitive: {},
        after_sensitive: { env: { variables: { API_KEY: true } } },
      },
      'update',
    )!;
    expect(JSON.stringify(change)).not.toMatch(/hunter2|old-key-value/);
    expect(byPath(change.fields)['env.variables.API_KEY']).toEqual({
      path: 'env.variables.API_KEY',
      before: SENSITIVE_TEXT,
      after: SENSITIVE_TEXT,
      hidden: 'sensitive',
    });
    expect(byPath(change.fields)['env.variables.LEVEL']).toMatchObject({ before: 'info', after: 'debug' });
  });

  it('hides a whole sensitive block, and an unchanged sensitive value is not listed', () => {
    const change = diffChange(
      {
        actions: ['update'],
        before: { settings: [{ value: SECRET }], token_block: { a: 1 }, password: SECRET },
        after: { settings: [{ value: `${SECRET}!` }], token_block: { a: 2 }, password: SECRET },
        before_sensitive: { settings: true },
        after_sensitive: { settings: true },
      },
      'update',
    )!;
    expect(JSON.stringify(change)).not.toContain(SECRET);
    expect(change.fields).toEqual([
      { path: 'settings', before: SENSITIVE_TEXT, after: SENSITIVE_TEXT, hidden: 'sensitive' },
      { path: 'token_block', before: SECRET_TEXT, after: SECRET_TEXT, hidden: 'secret' },
    ]);
  });

  it('hides secret-looking keys and sensitive values inside summarized containers', () => {
    const change = diffChange(
      {
        actions: ['update'],
        before: { config: [{ user: 'app', password: SECRET, nested: { key: SECRET } }] },
        after: { config: 'replaced-by-string' },
        before_sensitive: { config: [{ nested: { key: true } }] },
      },
      'update',
    )!;
    expect(JSON.stringify(change)).not.toContain(SECRET);
    expect(change.fields).toEqual([
      { path: 'config', before: '[{"user":"app","nested":{}}]', after: 'replaced-by-string' },
    ]);
  });

  it('hides a sensitive value that becomes unknown', () => {
    const change = diffChange(
      {
        actions: ['update'],
        before: { master: SECRET },
        after: {},
        before_sensitive: { master: true },
        after_unknown: { master: true },
      },
      'update',
    )!;
    expect(JSON.stringify(change)).not.toContain(SECRET);
    expect(change.fields).toEqual([
      { path: 'master', before: SENSITIVE_TEXT, hidden: 'sensitive', unknown: true },
    ]);
  });
});

describe('diffChange limits and paths', () => {
  it('truncates long values', () => {
    const change = diffChange(
      { actions: ['create'], before: null, after: { policy: 'x'.repeat(500) } },
      'create',
    )!;
    expect(change.fields[0]!.after!.length).toBe(MAX_VALUE_LENGTH);
    expect(change.fields[0]!.after!.endsWith('…')).toBe(true);
  });

  it('caps the number of fields per resource and counts the rest', () => {
    const after = Object.fromEntries(Array.from({ length: MAX_FIELD_CHANGES + 25 }, (_, i) => [`f${i}`, i]));
    const change = diffChange({ actions: ['create'], before: null, after }, 'create')!;
    expect(change.fields).toHaveLength(MAX_FIELD_CHANGES);
    expect(change.omitted).toBe(25);
  });

  it('formats paths like Terraform addresses', () => {
    expect(formatPath(['tags', 'Name'])).toBe('tags.Name');
    expect(formatPath(['ingress', 1, 'from_port'])).toBe('ingress[1].from_port');
    expect(formatPath(['tags', 'kubernetes.io/role'])).toBe('tags["kubernetes.io/role"]');
  });
});
