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

  it('names linked and changed resources only when the Labels button is on', () => {
    expect(isLinkedLabel('dependency')).toBe(true);
    expect(isLinkedLabel('peer')).toBe(true);
    // Unrelated, hovered-only and type-highlighted resources are not "linked".
    for (const state of ['dim', 'none', 'hover', 'primary', 'type'] as const) {
      expect(isLinkedLabel(state)).toBe(false);
    }
    // Labels off: a selection or a change choice names nothing beyond the hovered and selected resource.
    expect(shouldShowResourceLabel('dependency', 'db', null, false, false, true)).toBe(false);
    expect(shouldShowResourceLabel('peer', 'web-2', null, false, false, true)).toBe(false);
    expect(shouldShowResourceLabel('none', 'new-topic', null, false, true, true)).toBe(false);
    expect(shouldShowResourceLabel('primary', 'web-1', null, false, false, true)).toBe(true);
  });

  it('with Labels on, names only what is in focus while something is selected or Changes is on', () => {
    // Nothing in focus: the Labels button names every resource.
    expect(shouldShowResourceLabel('none', 'any', null, true, false, false)).toBe(true);
    // A selection: the selected resource and its dependencies and peers, nothing else.
    expect(shouldShowResourceLabel('dependency', 'db', null, true, false, true)).toBe(true);
    expect(shouldShowResourceLabel('peer', 'web-2', null, true, false, true)).toBe(true);
    expect(shouldShowResourceLabel('dim', 'other', null, true, false, true)).toBe(false);
    // The Changes view: the tinted resources, nothing else.
    expect(shouldShowResourceLabel('none', 'new-topic', null, true, true, true)).toBe(true);
    expect(shouldShowResourceLabel('dim', 'unchanged', null, true, false, true)).toBe(false);
    // A hovered resource is always named.
    expect(shouldShowResourceLabel('dim', 'other', 'other', true, false, true)).toBe(true);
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
