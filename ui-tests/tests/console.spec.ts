import { expect, Page, test } from '@playwright/test';
import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

/**
 * The minor version, `~0.9.0` gives `0.9` and `0.10.0a0` gives `0.10`.
 */
function minorVersion(version: string): string {
  return version.replace(/^[~^]/, '').split('.').slice(0, 2).join('.');
}

/**
 * The JupyterLite version Specta's app is built for, from its package.
 */
const appPackage = JSON.parse(
  fs.readFileSync(path.join(__dirname, '../../app/specta/package.json'), 'utf8')
);
const BUILT_FOR = minorVersion(
  appPackage.resolutions['@jupyterlite/application']
);

/**
 * The JupyterLite version that built the test site.
 */
const RUNNING = minorVersion(
  execSync('jupyter lite --version').toString().trim()
);

/**
 * Only the version Specta is built for must load without version warnings,
 * other versions may log them.
 */
const STRICT = BUILT_FOR === RUNNING;

/**
 * What the kernel logs at error level while working normally.
 */
const KNOWN_MESSAGES = [
  /^Run with XEUS/,
  /No such comm registered/,
  /^Message type: comm_msg/
];

/**
 * The path of a file under the app's folder, `/specta/top.jpeg` gives
 * `top.jpeg`.
 */
function appPath(url: string): string {
  return new URL(url).pathname.split('/').slice(2).join('/');
}

/**
 * Collect page errors, console errors, shared package version warnings,
 * which show when Specta and the JupyterLite it runs in don't match, and
 * files that fail to load. Call the result to read them. With another
 * JupyterLite version than the one Specta is built for, version warnings
 * are only listed in the test report.
 */
function trackConsole(page: Page): () => string[] {
  const info = test.info();
  const problems: string[] = [];
  const failed: string[] = [];
  const loadedFiles = new Set<string>();

  page.on('pageerror', error => problems.push(`page error: ${error.message}`));
  page.on('console', message => {
    const text = message.text();
    // Failed files are checked from the responses, which have their address
    if (
      text.startsWith('Failed to load resource') ||
      KNOWN_MESSAGES.some(known => known.test(text))
    ) {
      return;
    }
    if (message.type() === 'error') {
      problems.push(`error: ${text}`);
    } else if (
      message.type() === 'warning' &&
      /Unsatisfied version|singleton/i.test(text)
    ) {
      if (STRICT) {
        problems.push(`warning: ${text}`);
      } else {
        info.annotations.push({ type: 'version warning', description: text });
      }
    }
  });
  page.on('requestfailed', request => {
    // Requests the page cancels itself are not failures
    if (request.failure()?.errorText !== 'net::ERR_ABORTED') {
      problems.push(`request failed: ${request.url()}`);
    }
  });
  page.on('response', response => {
    if (response.status() >= 400) {
      failed.push(response.url());
    } else if (new URL(response.url()).pathname.startsWith('/files/')) {
      loadedFiles.add(appPath(response.url()));
    }
  });

  return () => [
    ...problems,
    // A rendered Markdown image first loads its link relative to the page,
    // then JupyterLab points it to the file
    ...failed
      .filter(url => !loadedFiles.has(appPath(url)))
      .map(url => `failed to load: ${url}`)
  ];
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
  test('Specta app: the file browser logs no errors', async ({ page }) => {
    const problems = trackConsole(page);

    await page.goto('specta/');
    await expect(page.locator('.specta-file-browser')).toBeVisible();
    await page.waitForTimeout(2000);

    expect(problems()).toEqual([]);
  });

  for (const path of [
    'test.ipynb',
    'saved-widgets.ipynb',
    'blog.ipynb',
    'slides.ipynb'
  ]) {
    test(`Specta app: ${path} logs no errors`, async ({ page }) => {
      const problems = trackConsole(page);

      await page.goto(`specta/index.html?path=${path}`);
      await waitForCells(page);

      expect(problems()).toEqual([]);
    });
  }

  test('JupyterLab preview: test.ipynb logs no errors', async ({ page }) => {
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

    expect(problems()).toEqual([]);
  });
});
