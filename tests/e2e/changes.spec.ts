import { expect, test, type Page } from '@playwright/test';
import { enterWorld, loadSample } from './helpers';

/** The Changes view: a dropdown tints what a plan adds, modifies, removes and replaces. Runs on every engine. */

// The fake key in single-az-changes.plan.json (scripts/make-change-samples.mjs). It must never reach the page.
const FAKE_API_KEY = 'not-a-real-key-not-a-real-key';

async function loaded(page: Page, landmarks: string) {
  const canvas = page.getByTestId('world-canvas');
  await expect(canvas).toHaveAttribute('data-ready', 'true', { timeout: 30_000 });
  await expect(canvas).toHaveAttribute('data-landmarks', landmarks, { timeout: 30_000 });
  await expect(canvas).toHaveAttribute('data-library', 'loaded', { timeout: 30_000 });
  return canvas;
}

test.describe('Changes view @smoke', () => {
  test('tints each kind of change, fades the rest, and shows what changed in both panels', async ({
    page,
  }) => {
    await enterWorld(page, 'Modern City');
    await loadSample(page, /Single-AZ changes/);
    const canvas = await loaded(page, '23');
    const changes = page.getByRole('combobox', { name: 'Changes' });
    await expect(changes).toHaveValue('off');
    await expect(canvas).toHaveAttribute('data-change-tints', '');
    await expect(canvas).toHaveAttribute('data-highlights', '');

    await changes.selectOption('all');
    await expect(canvas).toHaveAttribute('data-change-tints', 'create:2,update:5,delete:1,replace:1');
    // Unchanged resources fade exactly like they do while something is selected.
    await expect(canvas).toHaveAttribute('data-highlights', 'dim:14,none:9');
    // Names follow the Labels button: none while it is off.
    const changedLabels = page.locator('.resource-label--changed');
    await expect(page.locator('.resource-label')).toHaveCount(0);
    // With Labels on, only the tinted resources are named, with their Terraform symbol and change colour.
    await page.getByRole('button', { name: 'Labels' }).click();
    await expect(changedLabels).toHaveCount(9);
    await expect(page.locator('.resource-label')).toHaveCount(9);
    await changes.selectOption('create');
    await expect(canvas).toHaveAttribute('data-change-tints', 'create:2');
    await expect(changedLabels).toHaveCount(2);
    await expect(page.locator('.resource-label--change-create', { hasText: 'SNS topic' })).toHaveCount(1);
    await changes.selectOption('replace');
    await expect(canvas).toHaveAttribute('data-change-tints', 'replace:1');
    await expect(page.locator('.resource-label--change-replace')).toContainText('DynamoDB table');
    await changes.selectOption('update');
    await expect(canvas).toHaveAttribute('data-change-tints', 'update:5');
    await expect(changedLabels).toHaveCount(5);

    // Left: coloured counts per type. Right: coloured names, opened where the changes are.
    await expect(
      page.getByLabel('AWS model legend').getByTitle('Highlight every EC2 instance'),
    ).toContainText('~2');
    const panel = page.getByLabel('Infrastructure');
    const app0 = panel.getByRole('button', { name: 'single-az-app-0, will be updated in place' });
    await expect(app0).toBeVisible();
    await app0.click();
    const details = page.getByLabel('Resource details');
    await expect(details).toContainText('t3.micro → to t3.small');
    await expect(details.getByRole('region', { name: 'Planned change' })).toContainText('Update in place');
    // The selection keeps its beacon and relationships on top of the tints.
    await expect(canvas).toHaveAttribute('data-selected', 'aws_instance.app[0]');
    await expect(canvas).toHaveAttribute('data-change-tints', 'update:5');

    await details.getByRole('button', { name: /All resources/ }).click();
    await panel.getByRole('button', { name: 'processor, will be updated in place' }).click();
    await expect(details).toContainText('environment[0].variables.API_KEY');
    await expect(details).toContainText('(sensitive value)');
    expect(await page.content()).not.toContain(FAKE_API_KEY);

    // The tints belong to the plan, not the theme.
    await page.getByLabel('Theme').selectOption('haunted-world');
    await expect(canvas).toHaveAttribute('data-theme', 'haunted-world');
    await expect(canvas).toHaveAttribute('data-change-tints', 'update:5');

    await changes.selectOption('off');
    await expect(canvas).toHaveAttribute('data-change-tints', '');
    await expect(details.getByRole('region', { name: 'Planned change' })).toHaveCount(0);
    await expect(changedLabels).toHaveCount(0);
  });
});

test.describe('Changes view across Regions', () => {
  test('tints changes in both Regions and explains a replacement', async ({ page }) => {
    await enterWorld(page, 'Haunted World');
    await loadSample(page, /Multi-region changes/);
    const canvas = await loaded(page, '63');
    await page.getByRole('combobox', { name: 'Changes' }).selectOption('all');
    await expect(canvas).toHaveAttribute('data-change-tints', 'create:3,update:5,delete:2,replace:1');
    await expect
      .poll(async () => Number(await canvas.getAttribute('data-draw-calls')), { timeout: 15_000 })
      .toBeLessThan(600);

    const panel = page.getByLabel('Infrastructure');
    await panel.getByRole('button', { name: 'web-west-1, will be replaced' }).click();
    const change = page.getByLabel('Resource details').getByRole('region', { name: 'Planned change' });
    await expect(change).toContainText('Replace: destroy, then create');
    await expect(change).toContainText('ami');
    await expect(change).toContainText('forces replacement');
    await expect(page.getByLabel('Resource details')).toContainText('us-west-2');
  });
});
