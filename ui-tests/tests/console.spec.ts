import { expect, Page, test } from '@playwright/test';

/**
 * What the kernel logs at error level while working normally.
 */
const KNOWN_MESSAGES = [
  /^Run with XEUS/,
  /No such comm registered/,
  /^Message type: comm_msg/
];

/**
 * Collect page errors, console errors and shared package version warnings,
 * which show when Specta and the JupyterLite it runs in don't match.
 */
function trackConsole(page: Page): string[] {
  const problems: string[] = [];
  page.on('pageerror', error => problems.push(`page error: ${error.message}`));
  page.on('console', message => {
    const text = message.text();
    const reported =
      message.type() === 'error' ||
      (message.type() === 'warning' &&
        /Unsatisfied version|singleton/i.test(text));
    if (reported && !KNOWN_MESSAGES.some(known => known.test(text))) {
      problems.push(`${message.type()}: ${text}`);
    }
  });
  return problems;
}

/**
 * Wait until the document is rendered and every cell has run.
 */
async function waitForCells(page: Page): Promise<void> {
  await expect(page.locator('.specta-cell-output').first()).toBeAttached();
  await expect(
    page.locator('.specta-cell-placeholder, .specta-saved-output')
  ).toHaveCount(0);
  // Let late messages arrive
  await page.waitForTimeout(2000);
}

test.describe('Console', () => {
  test('the file tree logs no errors', async ({ page }) => {
    const problems = trackConsole(page);

    await page.goto('specta/');
    await expect(page.locator('.specta-file-browser')).toBeVisible();
    await page.waitForTimeout(2000);

    expect(problems).toEqual([]);
  });

  for (const path of [
    'test.ipynb',
    'saved-widgets.ipynb',
    'blog.ipynb',
    'slides.ipynb'
  ]) {
    test(`${path} logs no errors`, async ({ page }) => {
      const problems = trackConsole(page);

      await page.goto(`specta/index.html?path=${path}`);
      await waitForCells(page);

      expect(problems).toEqual([]);
    });
  }

  test('the JupyterLab preview logs no errors', async ({ page }) => {
    const problems = trackConsole(page);

    await page.goto('lab/index.html');
    await page
      .locator('.jp-DirListing-item', {
        has: page.getByText('test.ipynb', { exact: true })
      })
      .click({ button: 'right' });
    await page.getByText('Open With', { exact: true }).hover();
    await page.locator('.lm-Menu-itemLabel', { hasText: /^specta$/ }).click();
    await expect(
      page.locator('.jp-OutputArea-output').getByText('Hello from specta!')
    ).toBeVisible();
    await page.waitForTimeout(2000);

    expect(problems).toEqual([]);
  });
});
