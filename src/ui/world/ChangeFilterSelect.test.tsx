import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { useSelection } from '@/app/selection';
import { useSession } from '@/app/store';
import { importPlan } from '@/engine/graph/importPlan';
import single from '@/samples/single-az.plan.json';
import singleChanges from '@/samples/single-az-changes.plan.json';
import { ChangeFilterSelect } from './ChangeFilterSelect';

function graphOf(plan: unknown) {
  const result = importPlan(JSON.stringify(plan));
  if (!result.ok) throw new Error(result.error);
  return result.graph;
}

describe('ChangeFilterSelect', () => {
  beforeEach(() => useSelection.getState().clear());

  it('offers each change kind with Terraform symbols and counts', async () => {
    const user = userEvent.setup();
    render(<ChangeFilterSelect graph={graphOf(singleChanges)} />);
    const select = screen.getByRole('combobox', { name: 'Changes' });
    expect(select).toHaveValue('off');
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual([
      'Changes: off',
      'All changes (9)',
      '+ Added (2)',
      '~ Modified (5)',
      '- Removed (1)',
      '-/+ Replaced (1)',
    ]);
    await user.selectOptions(select, 'update');
    expect(useSelection.getState().changeFilter).toBe('update');
    expect(select).toHaveValue('update');
  });

  it('disables kinds the plan does not have', () => {
    // The original sample only creates resources.
    render(<ChangeFilterSelect graph={graphOf(single)} />);
    const option = (name: RegExp) => screen.getByRole('option', { name }) as HTMLOptionElement;
    expect(option(/Added \(21\)/).disabled).toBe(false);
    expect(option(/Modified/).disabled).toBe(true);
    expect(option(/Removed/).disabled).toBe(true);
    expect(option(/Replaced/).disabled).toBe(true);
  });

  it('is disabled when nothing changes, and a new plan turns the view off', () => {
    render(<ChangeFilterSelect graph={null} />);
    expect(screen.getByRole('combobox', { name: 'Changes' })).toBeDisabled();
    useSelection.getState().setChangeFilter('all');
    useSession.getState().setGraph(graphOf(singleChanges));
    expect(useSelection.getState().changeFilter).toBe('off');
  });
});
