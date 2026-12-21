import { expect, Page, test } from '@playwright/test';

/**
 * Fail the test on any uncaught error in the page.
 */
function trackPageErrors(page: Page): Error[] {
  const errors: Error[] = [];
  page.on('pageerror', error => errors.push(error));
  return errors;
}

/**
 * Wait until every cell has run, once the page shows the given heading.
 */
async function waitForCells(page: Page, heading: string): Promise<void> {
  await expect(page.getByRole('heading', { name: heading })).toBeVisible();
  await expect(
    page.locator('.specta-cell-placeholder, .specta-saved-output')
  ).toHaveCount(0);
}

test.describe('Specta', () => {
  test('renders the file tree', async ({ page }) => {
    const errors = trackPageErrors(page);

    await page.goto('specta/');

    const browser = page.locator('.specta-file-browser');
    await expect(browser).toBeVisible();
    await expect(browser.getByText('test.ipynb')).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('renders a notebook and executes its cells', async ({ page }) => {
    const errors = trackPageErrors(page);

    await page.goto('specta/index.html?path=test.ipynb');

    await expect(page.locator('.specta-topbar')).toBeVisible();
    await expect(page.locator('.specta-article-host-widget')).toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Specta UI test' })
    ).toBeVisible();

    // The string is built at runtime, so it only appears once the kernel ran the cell
    await expect(
      page.locator('.jp-OutputArea-output').getByText('Hello from specta!')
    ).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('matches the reference screenshot', async ({ page }) => {
    await page.goto('specta/index.html?path=test.ipynb');

    // Wait for the kernel to have run the cell, so the page is fully rendered
    await expect(
      page.locator('.jp-OutputArea-output').getByText('Hello from specta!')
    ).toBeVisible();

    await expect(page).toHaveScreenshot('notebook-article.png', {
      // The kernel status indicator changes while the kernel is busy
      mask: [page.locator('.jp-Statusbar-ProgressCircle')]
    });
  });

  test('shows saved widgets until the kernel output replaces them', async ({
    page
  }) => {
    const errors = trackPageErrors(page);

    await page.goto('specta/index.html?path=saved-widgets.ipynb');

    // Restored from the notebook's saved widget state
    const saved = page.locator('.specta-saved-output');
    await expect(saved.locator('.widget-readout')).toHaveText('72');

    // Replaced by the slider the kernel creates
    await expect(saved).toHaveCount(0);
    await expect(
      page.locator('.specta-cell-output .widget-readout')
    ).toHaveText('0');

    expect(errors).toEqual([]);
  });

  test('matches the blog reference screenshots', async ({ page }) => {
    await page.goto('specta/index.html?path=blog.ipynb');
    await waitForCells(
      page,
      'Data Visualization in Jupyter Notebooks using Apache Echarts'
    );

    const charts = page.locator('.specta-cell-output:has(canvas)');
    await expect(charts.first()).toBeVisible();
    // Let the chart animations finish
    await page.waitForTimeout(2000);

    await expect(page).toHaveScreenshot('blog-article.png', {
      mask: [page.locator('.jp-Statusbar-ProgressCircle')]
    });
    const count = await charts.count();
    for (let i = 0; i < count; i++) {
      await expect(charts.nth(i)).toHaveScreenshot(`blog-chart-${i}.png`);
    }
  });

  test('matches the slides reference screenshots', async ({ page }) => {
    await page.goto('specta/index.html?path=slides.ipynb');
    await waitForCells(page, 'Specta Presentation');

    await expect(page).toHaveScreenshot('slides-title.png');

    // Go forward to the slide with the chart
    const chart = page.locator('.reveal .slides > section.present canvas');
    for (let i = 0; i < 10 && (await chart.count()) === 0; i++) {
      await page.keyboard.press('ArrowRight');
    }
    await expect(chart.first()).toBeVisible();
    // Let the slide transition and the chart animation finish
    await page.waitForTimeout(2000);

    await expect(page).toHaveScreenshot('slides-chart.png');
  });
});
