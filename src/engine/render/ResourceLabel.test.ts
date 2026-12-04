import { describe, expect, it } from 'vitest';
import {
  isLabelInRange,
  isLinkedLabel,
  isPriorityLabel,
  NEAR_LABEL_DISTANCE,
  shouldShowResourceLabel,
} from './resourceLabelVisibility';

describe('shouldShowResourceLabel', () => {
  it('shows all labels when the player enables the label layer', () => {
    expect(shouldShowResourceLabel('dim', 'a', null, true)).toBe(true);
  });

  it('always shows a selected resource and a type-level highlight', () => {
    expect(shouldShowResourceLabel('primary', 'a', null, false)).toBe(true);
    expect(shouldShowResourceLabel('type', 'a', null, false)).toBe(true);
  });

  it('shows a hovered dependency or peer even while another resource remains selected', () => {
    expect(shouldShowResourceLabel('dependency', 'dependency', 'dependency', false)).toBe(true);
    expect(shouldShowResourceLabel('peer', 'peer', 'peer', false)).toBe(true);
    expect(shouldShowResourceLabel('dim', 'other', 'peer', false)).toBe(false);
  });

  it('names every resource linked to the selection, without hover or the label layer', () => {
    expect(shouldShowResourceLabel('dependency', 'db', null, false)).toBe(true);
    expect(shouldShowResourceLabel('peer', 'web-2', null, false)).toBe(true);
    expect(isLinkedLabel('dependency')).toBe(true);
    expect(isLinkedLabel('peer')).toBe(true);
    // Unrelated, hovered-only and type-highlighted resources are not "linked".
    for (const state of ['dim', 'none', 'hover', 'primary', 'type'] as const) {
      expect(isLinkedLabel(state)).toBe(false);
    }
    expect(shouldShowResourceLabel('dim', 'other', null, false)).toBe(false);
    expect(shouldShowResourceLabel('none', 'other', null, false)).toBe(false);
  });

  it('names every resource the Changes view tints, and no other unrelated resource', () => {
    expect(shouldShowResourceLabel('none', 'new-topic', null, false, true)).toBe(true);
    expect(shouldShowResourceLabel('none', 'unchanged', null, false, false)).toBe(false);
    expect(shouldShowResourceLabel('dim', 'unchanged', null, false)).toBe(false);
  });

  it('treats hovered, selected and type-highlighted resources as priority labels', () => {
    expect(isPriorityLabel('none', 'a', 'a')).toBe(true);
    expect(isPriorityLabel('primary', 'a', null)).toBe(true);
    expect(isPriorityLabel('type', 'a', null)).toBe(true);
    expect(isPriorityLabel('dependency', 'a', 'b')).toBe(false);
    expect(isPriorityLabel('dim', 'a', null)).toBe(false);
  });

  it('keeps priority and linked labels at any distance and limits ordinary labels to nearby resources', () => {
    expect(isLabelInRange(true, 500)).toBe(true);
    expect(isLabelInRange(false, NEAR_LABEL_DISTANCE)).toBe(true);
    expect(isLabelInRange(false, NEAR_LABEL_DISTANCE + 1)).toBe(false);
    // The Labels HUD control intentionally reveals every resource, even from orbit.
    expect(isLabelInRange(false, 500, true)).toBe(true);
  });
});
