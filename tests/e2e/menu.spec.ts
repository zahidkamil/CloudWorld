import { expect, test } from '@playwright/test';
import { enterWorld } from './helpers';

test.describe('Start menu @smoke', () => {
  test('settings choose the default world, and it survives a reload', async ({ page }) => {
    await page.goto('./');
    await page
      .getByRole('navigation', { name: 'Main menu' })
      .getByRole('button', { name: /^Settings/ })
      .click();
    await expect(page.getByText('Default mission')).toHaveCount(0);
    await page.getByRole('radio', { name: 'Haunted World' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'default world' })).toBeVisible();

    await page.reload();
    await expect(page.getByRole('button', { name: /Quick play/ })).toContainText('Haunted World');

    await page.getByRole('button', { name: /Quick play/ }).click();
    await expect(page.getByLabel('Theme')).toHaveValue('haunted-world');
  });

  test('the world screen marks the default and offers only the built worlds', async ({ page }) => {
    await page.goto('./');
    await page
      .getByRole('navigation', { name: 'Main menu' })
      .getByRole('button', { name: /^World/ })
      .click();
    await expect(page.getByRole('button', { name: /^Modern City\./ })).toContainText('Default');
    await expect(page.getByRole('button', { name: /^Haunted World\./ })).toBeEnabled();
    await expect(page.getByText('Coming soon')).toHaveCount(0);
  });

  test('choosing a world starts it directly, with no mission picker and no Attack Path', async ({ page }) => {
    await enterWorld(page, 'Haunted World');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByLabel('Theme')).toHaveValue('haunted-world');
    await expect(page.getByRole('button', { name: 'Attack Path' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Showcase' })).toHaveCount(0);
  });
});
