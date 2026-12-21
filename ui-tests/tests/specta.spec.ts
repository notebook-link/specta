import { expect, Page, test } from '@playwright/test';

/**
 * Fail the test on any uncaught error in the page.
 */
function trackPageErrors(page: Page): Error[] {
  const errors: Error[] = [];
  page.on('pageerror', error => errors.push(error));
  return errors;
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
});
