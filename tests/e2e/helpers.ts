import { expect, type Page } from '@playwright/test';

export type WorldName = 'Modern City' | 'Haunted World';

/** Start menu -> World -> pick a world. Choosing a world starts it. */
export async function enterWorld(page: Page, world: WorldName = 'Modern City') {
  await page.goto('./');
  await page
    .getByRole('navigation', { name: 'Main menu' })
    .getByRole('button', { name: /^World/ })
    .click();
  await page.getByRole('button', { name: new RegExp(`^${world}\\.`) }).click();
  await expect(page.getByRole('button', { name: 'Enter diorama' })).toBeVisible();
  await page.getByRole('button', { name: 'Enter diorama' }).click();
  await expect(page.getByRole('button', { name: /Menu/ })).toBeVisible();
}

/** Opens the import dialog from the world screen, previews a bundled sample, and loads it. */
export async function loadSample(page: Page, name: RegExp) {
  await page.getByLabel('Infrastructure').getByRole('button', { name: 'Import plan' }).click();
  await page.getByRole('dialog').getByRole('button', { name }).click();
  await page.getByRole('button', { name: 'Load world' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
}
