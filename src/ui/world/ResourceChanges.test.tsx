import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { importPlan } from '@/engine/graph/importPlan';
import singleChanges from '@/samples/single-az-changes.plan.json';
import { ResourceChanges } from './ResourceChanges';

const result = importPlan(JSON.stringify(singleChanges));
if (!result.ok) throw new Error(result.error);
const resource = (id: string) => result.graph.resources.find((r) => r.id === id)!;
const secret = (singleChanges as unknown as { variables: { api_key: { value: string } } }).variables.api_key
  .value;

describe('ResourceChanges', () => {
  it('shows an update like terraform plan: the field, its old value and its new value', () => {
    render(<ResourceChanges resource={resource('aws_instance.app[0]')} />);
    const section = screen.getByRole('region', { name: 'Planned change' });
    expect(section).toHaveTextContent('Update in place');
    expect(section).toHaveTextContent('instance_type');
    expect(section).toHaveTextContent('t3.micro → to t3.small');
    expect(within(section).getByText('Changed fields').closest('details')).toHaveAttribute('open');
  });

  it('says a sensitive value is present without ever showing it', () => {
    const { container } = render(<ResourceChanges resource={resource('aws_lambda_function.processor')} />);
    expect(container).toHaveTextContent('environment[0].variables.API_KEY');
    expect(container).toHaveTextContent('(sensitive value)');
    expect(container.innerHTML).not.toContain(secret);
  });

  it('explains a replacement, its order, its reason and the field that forces it', () => {
    render(<ResourceChanges resource={resource('aws_dynamodb_table.orders')} />);
    const section = screen.getByRole('region', { name: 'Planned change' });
    expect(section).toHaveTextContent('Replace: destroy, then create');
    expect(section).toHaveTextContent('A changed field cannot be updated in place.');
    expect(section).toHaveTextContent('forces replacement');
    // Changed values stay in view; new computed values are grouped and collapsed below them.
    const list = within(section).getByText('Changed fields').closest('details')!;
    expect(list.querySelector('ul')).toHaveTextContent('single-az-orders → to single-az-orders-v2');
    expect(list.querySelector('ul')).toHaveTextContent('arn');
    const later = within(section)
      .getByText(/new values known after apply/)
      .closest('details')!;
    expect(later).not.toHaveAttribute('open');
    expect(later).toHaveTextContent('stream_arn');
  });

  it('collapses the full field list for creates and deletes, and explains why a resource goes', () => {
    render(<ResourceChanges resource={resource('aws_s3_bucket.assets["reports"]')} />);
    const section = screen.getByRole('region', { name: 'Planned change' });
    expect(section).toHaveTextContent('Destroy');
    expect(section).toHaveTextContent('Its for_each key was removed from the configuration.');
    expect(within(section).getByText('All fields').closest('details')).not.toHaveAttribute('open');
  });

  it('says when a resource does not change', () => {
    render(<ResourceChanges resource={resource('aws_vpc.main')} />);
    expect(screen.getByRole('region', { name: 'Planned change' })).toHaveTextContent('No change.');
  });
});
