import { expect, Page, test } from '@playwright/test';
import * as fs from 'fs';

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
  test('Specta app: renders the file tree', async ({ page }) => {
    const errors = trackPageErrors(page);

    await page.goto('specta/');

    const browser = page.locator('.specta-file-browser');
    await expect(browser).toBeVisible();
    await expect(browser.getByText('test.ipynb')).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('Specta app: renders a notebook and executes its cells', async ({
    page
  }) => {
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

  test('Specta app: matches the reference screenshot', async ({ page }) => {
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

  test('Specta app: shows saved widgets until the kernel output replaces them', async ({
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

  test('Specta app: matches the blog reference screenshots', async ({
    page
  }) => {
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

  test('Specta app: matches the slides reference screenshots', async ({
    page
  }) => {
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

  test('JupyterLab preview: saves the notebook as an HTML page', async ({
    page,
    browser
  }, testInfo) => {
    const errors = trackPageErrors(page);
    const fileItem = (name: string) =>
      page.locator('.jp-DirListing-item', {
        has: page.getByText(name, { exact: true })
      });

    // The Export section is only in the preview, opened from JupyterLab
    await page.goto('lab/index.html');
    await fileItem('html-export.ipynb').click({ button: 'right' });
    await page.getByText('Open With', { exact: true }).hover();
    await page.locator('.lm-Menu-itemLabel', { hasText: /^specta$/ }).click();
    await expect(
      page.locator('.specta-output-host .widget-readout')
    ).toHaveText('4.00');

    await page.locator('.specta-topbar-right .specta-icon-button').click();
    await page.getByRole('button', { name: 'Save HTML page' }).click();
    await expect(page.getByText(/Last HTML page/)).toBeVisible();
    expect(errors).toEqual([]);

    // Download the saved page
    await page.keyboard.press('Escape');
    await fileItem('html-export.ipynb.html').click({ button: 'right' });
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('.lm-Menu-itemLabel', { hasText: /^Download$/ }).click()
    ]);
    const html = fs.readFileSync(await download.path(), 'utf8');

    expect(html.startsWith('<!DOCTYPE html>')).toBe(true);
    expect(html).toContain('<meta name="specta-hash"');
    expect(html).toContain('application/vnd.jupyter.widget-state+json');
    // The MathJax fonts come from the CDN, not from the server that saved it
    const mathJaxFonts = [
      ...html.matchAll(/url\(['"]?([^'")]*MathJax_[\w-]+\.woff)/g)
    ].map(match => match[1]);
    expect(mathJaxFonts.length).toBeGreaterThan(0);
    for (const url of mathJaxFonts) {
      expect(url.startsWith('https://cdn.jsdelivr.net/npm/')).toBe(true);
    }

    // Open the page on its own
    const file = testInfo.outputPath('html-export.html');
    fs.writeFileSync(file, html);

    const saved = await browser.newPage();
    const savedErrors = trackPageErrors(saved);
    await saved.goto(`file://${file}`);
    await expect(
      saved.getByRole('heading', { name: 'HTML export' })
    ).toBeVisible();
    await expect(
      saved.locator('.jp-MarkdownOutput mjx-container')
    ).toBeVisible();
    // Widgets rendered from their saved state, labels typeset with MathJax
    await expect(saved.locator('.widget-readout')).toHaveText('4.00');
    await expect(saved.locator('.widget-label .MathJax_CHTML')).toHaveCount(2);
    await saved.evaluate(() => document.fonts.ready);
    expect(savedErrors).toEqual([]);

    await expect(saved).toHaveScreenshot('html-export-page.png');

    // The page follows the theme asked in its address
    const dark = await browser.newPage();
    await dark.goto(`file://${file}#theme=dark`);
    await expect(dark.locator('body')).toHaveAttribute(
      'data-jp-theme-light',
      'false'
    );
  });
});
