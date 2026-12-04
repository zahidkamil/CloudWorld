import { expect, test, type Page } from '@playwright/test';
import { enterWorld, loadSample } from './helpers';

/** The 3D world built from the graph: islands, landmarks, hover, click, focus, highlights. Runs on every engine. */

const EC2 = 'aws_instance.web_east[0]';

async function ready(page: Page, expectLibrary = false) {
  const canvas = page.getByTestId('world-canvas');
  await expect(canvas).toHaveAttribute('data-ready', 'true', { timeout: 30_000 });
  await expect(canvas).toHaveAttribute('data-landmarks', '60', { timeout: 30_000 });
  if (expectLibrary) await expect(canvas).toHaveAttribute('data-library', 'loaded', { timeout: 30_000 });
  await expect
    .poll(async () => Number(await canvas.getAttribute('data-frames')), { timeout: 30_000 })
    .toBeGreaterThanOrEqual(30);
  await expect(canvas).toHaveAttribute('data-camera-settled', 'true', { timeout: 15_000 });
  return canvas;
}

/** Centre of the part of the canvas that the side panels leave free: where a focused resource appears. */
async function freeCentre(page: Page) {
  const canvas = (await page.getByTestId('world-canvas').boundingBox())!;
  const panel = (await page.getByLabel('Infrastructure').boundingBox())!;
  const legend = (await page.getByLabel('AWS model legend').boundingBox())!;
  return { x: (legend.x + legend.width + panel.x - 14) / 2, y: canvas.y + canvas.height / 2 };
}

async function focusFromPanel(page: Page, name: string) {
  const panel = page.getByLabel('Infrastructure');
  await panel.getByRole('button', { name: 'Expand all' }).click();
  await panel.getByRole('button', { name, exact: true }).first().click();
}

test.describe('World map (globe)', () => {
  test('the world shows every Region and AZ together; the World map shows where they are on Earth', async ({
    page,
  }) => {
    await enterWorld(page, 'Modern City');
    const canvas = await ready(page, true);
    await expect(canvas).toHaveAttribute('data-view', 'diorama');
    await expect(canvas).toHaveAttribute('data-landmarks', '60');
    await expect(canvas).toHaveAttribute('data-islands', '3');

    await page.getByRole('button', { name: 'World map' }).click();
    await expect(canvas).toHaveAttribute('data-view', 'orbit');
    await expect(canvas).toHaveAttribute('data-region-pins', '2');
    await expect(canvas).toHaveAttribute('data-az-pins', '6');
    await expect.poll(async () => Number(await canvas.getAttribute('data-map-links'))).toBeGreaterThan(0);
    await expect(page.getByText('us-east-1', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('us-west-2', { exact: true }).first()).toBeVisible();

    await page.getByRole('button', { name: 'Back to world' }).click();
    await expect(canvas).toHaveAttribute('data-view', 'diorama');
    await expect(canvas).toHaveAttribute('data-landmarks', '60', { timeout: 30_000 });
  });
});

test.describe('3D world from the graph', () => {
  test('draws a landmark for every resource on one island per region plus the global hub', async ({
    page,
  }) => {
    await enterWorld(page, 'Modern City');
    const canvas = await ready(page, true);
    await expect(canvas).toHaveAttribute('data-islands', '3');
    // The empty ground is filled with ambient terrain, never left bare.
    expect(Number(await canvas.getAttribute('data-fill-items'))).toBeGreaterThan(50);
    // Shared geometry keeps the number of draw calls modest for the sample.
    expect(Number(await canvas.getAttribute('data-draw-calls'))).toBeLessThan(600);
    await expect(page.getByText('us-east-1', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('us-west-2', { exact: true }).first()).toBeVisible();
  });

  test('the left model legend shows actual resource thumbnails and can highlight a type', async ({
    page,
  }) => {
    await enterWorld(page, 'Modern City');
    const canvas = await ready(page, true);
    const legend = page.getByLabel('AWS model legend');
    await expect(legend).toBeVisible();
    await expect(legend).toContainText('glowing octagonal base');
    await expect(legend.locator('img').first()).toBeVisible();
    await expect
      .poll(async () =>
        legend
          .locator('img')
          .first()
          .evaluate((image: HTMLImageElement) => image.naturalWidth),
      )
      .toBeGreaterThan(0);
    await legend.getByTitle('Highlight every EC2 instance').click();
    await expect.poll(async () => (await canvas.getAttribute('data-highlights')) ?? '').toMatch(/type:5/);
    await expect(legend.getByTitle('Highlight every EC2 instance')).toHaveAttribute('aria-pressed', 'true');
  });

  test('focusing a resource from the panel flies the camera to it, and clicking it in the scene selects it', async ({
    page,
  }) => {
    await enterWorld(page, 'Modern City');
    const canvas = await ready(page);
    await focusFromPanel(page, 'web-east-0');
    await expect(canvas).toHaveAttribute('data-selected', EC2);
    await expect(page.getByLabel('Resource details')).toContainText('EC2 instance');
    await expect(canvas).toHaveAttribute('data-camera-settled', 'true', { timeout: 15_000 });

    // Deselect, then pick the same landmark by clicking it where the camera is looking.
    await page.getByRole('button', { name: /All resources/ }).click();
    await expect(canvas).toHaveAttribute('data-selected', '');
    const { x, y } = await freeCentre(page);
    await page.mouse.move(x, y);
    await expect(canvas).toHaveAttribute('data-hovered', EC2);
    await expect(canvas).toHaveAttribute('data-hover-scale', '1.18');
    await page.mouse.click(x, y);
    await expect(canvas).toHaveAttribute('data-selected', EC2);
  });

  test('a resource label keeps the same on-screen size from near and far', async ({ page }) => {
    // Software WebGL can make the repeated zoom-and-settle sequence approach the default 60 s CI timeout.
    test.slow();
    await enterWorld(page, 'Modern City');
    const canvas = await ready(page);
    const cameraDistance = async () => Number((await canvas.getAttribute('data-camera-distance')) ?? 0);
    /** Waits until the camera has stopped moving (flights and damping finished). */
    const stableDistance = async () => {
      let previous = -1;
      await expect
        .poll(
          async () => {
            const now = await cameraDistance();
            const still = Math.abs(now - previous) < 0.15;
            previous = now;
            return still;
          },
          { timeout: 20_000, intervals: [500] },
        )
        .toBe(true);
      return previous;
    };
    await focusFromPanel(page, 'web-east-0');
    await expect(canvas).toHaveAttribute('data-selected', EC2);
    const label = page.locator('.resource-label--primary').first();
    await expect(label).toBeVisible();
    // The focus flight ends about 15 units from the target. Wait for it to arrive, then for the camera to rest.
    await expect.poll(cameraDistance, { timeout: 20_000 }).toBeLessThan(25);
    const nearDistance = await stableDistance();
    const near = (await label.boundingBox())!;
    expect(near.width).toBeGreaterThan(90);

    // Pull the camera far back: the label must not shrink.
    const { x, y } = await freeCentre(page);
    await page.mouse.move(x, y);
    for (let i = 0; i < 24; i += 1) {
      await page.mouse.wheel(0, 500);
      await page.waitForTimeout(60);
    }
    const farDistance = await stableDistance();
    expect(farDistance).toBeGreaterThan(nearDistance * 1.6);
    await expect(label).toBeVisible();
    const far = (await label.boundingBox())!;
    expect(Math.abs(far.width - near.width)).toBeLessThanOrEqual(2);
    expect(Math.abs(far.height - near.height)).toBeLessThanOrEqual(2);
  });

  test('selecting highlights dependencies and shared peers, and dims the rest', async ({ page }) => {
    await enterWorld(page, 'Haunted World');
    const canvas = await ready(page, true);
    await expect(canvas).toHaveAttribute('data-highlights', '');
    await focusFromPanel(page, 'web-east-0');
    await expect(canvas).toHaveAttribute('data-focus-mode', 'true');
    await expect
      .poll(async () => Number(await canvas.getAttribute('data-connection-links')))
      .toBeGreaterThan(5);
    const focusShot = await canvas.screenshot();
    const highlights = await expect
      .poll(async () => (await canvas.getAttribute('data-highlights')) ?? '')
      .toMatch(/primary:1/)
      .then(async () => (await canvas.getAttribute('data-highlights')) ?? '');
    const counts = Object.fromEntries(highlights.split(',').map((p) => p.split(':') as [string, string]));
    expect(Number(counts.dependency)).toBeGreaterThan(0);
    expect(Number(counts.peer)).toBeGreaterThanOrEqual(2); // the other two web servers share the security group
    expect(Number(counts.dim)).toBeGreaterThan(30);

    // The visual legend now occupies the left side, so clear through the inspector instead of clicking that panel.
    await page.getByRole('button', { name: /All resources/ }).click();
    await expect(canvas).toHaveAttribute('data-selected', '');
    await expect(canvas).toHaveAttribute('data-highlights', '');
    await expect(canvas).toHaveAttribute('data-focus-mode', 'false');
    const normalShot = await canvas.screenshot();
    expect(focusShot.equals(normalShot), 'focus mode should visibly subdue the unrelated world').toBe(false);
  });

  test('switching theme keeps the same landmarks and the same selection', async ({ page }) => {
    await enterWorld(page, 'Modern City');
    const canvas = await ready(page);
    await focusFromPanel(page, 'web-east-0');
    await expect(canvas).toHaveAttribute('data-selected', EC2);
    const highlightsBefore = await canvas.getAttribute('data-highlights');

    await page.getByLabel('Theme').selectOption('haunted-world');
    await expect(canvas).toHaveAttribute('data-theme', 'haunted-world');
    await expect(canvas).toHaveAttribute('data-landmarks', '60');
    await expect(canvas).toHaveAttribute('data-selected', EC2);
    await expect(canvas).toHaveAttribute('data-highlights', highlightsBefore ?? '');
  });

  test('Fit view frames the whole world again, and a different plan rebuilds the world', async ({ page }) => {
    await enterWorld(page, 'Modern City');
    const canvas = await ready(page);
    await focusFromPanel(page, 'web-east-0');
    await page.getByRole('button', { name: 'Fit view' }).click();
    await expect(canvas).toHaveAttribute('data-selected', '');

    await loadSample(page, /Single-AZ sample/);
    await expect(canvas).toHaveAttribute('data-landmarks', '21');
    await expect(canvas).toHaveAttribute('data-islands', '2');
  });
});

test.describe('legend highlighting and nameplates', () => {
  test('shows Type (name) for hovered / selected resources and toggles every label', async ({ page }) => {
    await enterWorld(page, 'Modern City');
    const canvas = await ready(page);
    await focusFromPanel(page, 'web-east-0');
    const selectedLabel = page.locator('.resource-label--primary');
    await expect(selectedLabel).toContainText('EC2 instance');
    await expect(selectedLabel).toContainText('web-east-0');

    // With Labels off, only the selected resource is named.
    const linkedLabels = page.locator('.resource-label--linked');
    await expect(page.locator('.resource-label')).toHaveCount(1);
    await expect(linkedLabels).toHaveCount(0);
    const highlights = (await canvas.getAttribute('data-highlights')) ?? '';
    const counts = Object.fromEntries(highlights.split(',').map((p) => p.split(':') as [string, string]));
    const linkedCount = Number(counts.dependency ?? 0) + Number(counts.peer ?? 0);
    expect(linkedCount).toBeGreaterThan(0);

    // Labels on with a selection: the selection and its linked resources (cyan dependencies, amber peers) only.
    const labels = page.getByRole('button', { name: 'Labels' });
    await labels.click();
    await expect(labels).toHaveAttribute('aria-pressed', 'true');
    await expect(linkedLabels).toHaveCount(linkedCount);
    await expect(page.locator('.resource-label--linked.resource-label--dependency').first()).toBeVisible();
    await expect(page.locator('.resource-label--linked.resource-label--peer').first()).toBeVisible();
    await expect(page.locator('.resource-label')).toHaveCount(linkedCount + 1);

    // Clearing the selection: the Labels button names every resource as a compact layer.
    await page.getByRole('button', { name: /All resources/ }).click();
    await expect(canvas).toHaveAttribute('data-selected', '');
    await expect(page.locator('.resource-label')).toHaveCount(60);
    await expect(page.locator('.resource-label--layer')).toHaveCount(60);
    await labels.click();
    await expect(labels).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('.resource-label')).toHaveCount(0);
  });

  test('both side panels collapse to a tab and expand again', async ({ page }) => {
    await enterWorld(page, 'Modern City');
    await ready(page, true);
    const legend = page.getByLabel('AWS model legend');
    const panel = page.getByRole('complementary', { name: 'Infrastructure' });
    await page.getByRole('button', { name: 'Collapse the left panel' }).click();
    await expect(legend).toHaveCount(0);
    await page.getByRole('button', { name: 'Collapse the right panel' }).click();
    await expect(panel).toHaveCount(0);
    await page.getByRole('button', { name: 'Expand the left panel' }).click();
    await expect(legend).toBeVisible();
    await page.getByRole('button', { name: 'Expand the right panel' }).click();
    await expect(panel).toBeVisible();
    await expect(panel).toContainText('60 resources');
  });

  test('the legend highlights every resource of a selected type', async ({ page }) => {
    await enterWorld(page, 'Haunted World');
    const canvas = await ready(page);
    const panel = page.getByLabel('Infrastructure');
    await panel.getByRole('button', { name: 'Expand all' }).click();
    await panel.getByRole('button', { name: 'Highlight all EC2 instance' }).click();
    await expect(canvas).toHaveAttribute('data-selected', '');
    await expect.poll(async () => (await canvas.getAttribute('data-highlights')) ?? '').toMatch(/type:5/);
    await expect(page.getByRole('button', { name: 'Clear type highlight' })).toBeVisible();
    await panel.getByRole('button', { name: 'Clear type highlight' }).click();
    await expect(canvas).toHaveAttribute('data-highlights', '');
  });
});

test.describe('Modern City lighting', () => {
  test('night preset changes the City scene without changing the graph or selection', async ({ page }) => {
    await enterWorld(page, 'Modern City');
    const canvas = await ready(page, true);
    await focusFromPanel(page, 'web-east-0');
    const before = await canvas.screenshot();
    await page.getByRole('button', { name: 'Night lights' }).click();
    await expect(page.getByRole('button', { name: 'Daylight' })).toBeVisible();
    await expect(canvas).toHaveAttribute('data-selected', EC2);
    await page.waitForTimeout(300);
    const after = await canvas.screenshot();
    expect(before.equals(after), 'night lighting should visibly change the same city models').toBe(false);
  });
});
