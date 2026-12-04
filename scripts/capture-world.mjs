// Development-only: opens a world with a bundled sample and saves a 1440x900 screenshot.
// Usage: node scripts/capture-world.mjs <baseUrl> <World name> <sample regex> <out.png> [waitMs]
import { chromium } from '@playwright/test';

const [
  base = 'http://127.0.0.1:5199/CloudWorld/',
  world = 'AWS Icons',
  sample = 'Single-AZ sample',
  out = '.screenshots/world.png',
  wait = '5000',
] = process.argv.slice(2);

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', (e) => process.stderr.write(`page error: ${e.message}\n`));
await page.goto(base);
await page
  .getByRole('navigation', { name: 'Main menu' })
  .getByRole('button', { name: /^World/ })
  .click();
await page.getByRole('button', { name: new RegExp(`^${world}\\.`) }).click();
await page.getByRole('button', { name: /Menu/ }).waitFor();
await page.getByLabel('Infrastructure').getByRole('button', { name: 'Import plan' }).click();
await page
  .getByRole('dialog')
  .getByRole('button', { name: new RegExp(sample) })
  .click();
await page.getByRole('button', { name: 'Load world' }).click();
await page.waitForTimeout(Number(wait));
await page.screenshot({ path: out });
await browser.close();
