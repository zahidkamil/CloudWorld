import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { useSelection } from '@/app/selection';
import { useSession } from '@/app/store';
import { importPlan } from '@/engine/graph/importPlan';
import singleChanges from '@/samples/single-az-changes.plan.json';
import { GraphInspector } from './GraphInspector';

const result = importPlan(JSON.stringify(singleChanges));
if (!result.ok) throw new Error(result.error);
const graph = result.graph;

describe('GraphInspector with the Changes view', () => {
  beforeEach(() => {
    useSession.getState().setGraph(graph);
  });

  it('colours the resources the filter shows, with their Terraform symbol', async () => {
    const user = userEvent.setup();
    render(<GraphInspector />);
    const panel = screen.getByLabelText('Infrastructure');
    await user.click(within(panel).getByRole('button', { name: 'Expand all' }));
    const app0 = () => within(panel).getByRole('button', { name: /^(~ )?single-az-app-0/ });
    expect(app0()).not.toHaveClass('is-changed');

    act(() => useSelection.getState().setChangeFilter('update'));
    expect(app0()).toHaveClass('change-text--update');
    expect(app0()).toHaveTextContent('~single-az-app-0');
    // The symbol is decorative; screen readers hear the change in words.
    expect(app0()).toHaveAccessibleName('single-az-app-0, will be updated in place');
    expect(app0()).not.toHaveTextContent('will be updated');
    // The new SNS topic (named "alerts", it has no Name tag) is not part of "Modified".
    expect(within(panel).getByRole('button', { name: /^alerts/ })).not.toHaveClass('is-changed');

    act(() => useSelection.getState().setChangeFilter('all'));
    expect(within(panel).getByRole('button', { name: 'alerts, will be created' })).toHaveClass(
      'change-text--create',
    );
  });

  it('shows the old and new value of a changed attribute and the planned change', async () => {
    render(<GraphInspector />);
    act(() => {
      useSelection.getState().setChangeFilter('all');
      useSelection.getState().select('aws_instance.app[0]');
    });
    const card = screen.getByRole('article', { name: 'Resource details' });
    expect(card).toHaveTextContent('instance_typet3.micro → to t3.small');
    expect(within(card).getByRole('region', { name: 'Planned change' })).toHaveTextContent('Update in place');

    act(() => useSelection.getState().setChangeFilter('off'));
    expect(screen.queryByRole('region', { name: 'Planned change' })).toBeNull();
    expect(card).toHaveTextContent('instance_typet3.small');
  });
});
