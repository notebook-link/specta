import { PageConfig, URLExt } from '@jupyterlab/coreutils';
import { SimplifiedOutputArea } from '@jupyterlab/outputarea';

import templateUrl from '../../style/page.html';
import darkTheme from '../../style/themes/dark.raw.css';
import lightTheme from '../../style/themes/light.raw.css';
import type { SpectaCellOutput } from '../specta_cell_output';
import { collectWidgetState } from './capture';
import {
  IWidgetManagerState,
  WIDGET_STATE_MIMETYPE,
  WIDGET_VIEW_MIMETYPE
} from './format';

// The scripts ipywidgets' "Embed widgets" uses
const REQUIREJS_URL =
  'https://cdnjs.cloudflare.com/ajax/libs/require.js/2.3.4/require.min.js';
const EMBED_DIR =
  'https://cdn.jsdelivr.net/npm/@jupyter-widgets/html-manager@^1.0.1/dist/';

/**
 * Turn a rendered Specta view into an HTML page.
 */
export async function renderHtml(options: {
  node: HTMLElement;
  outputs: SpectaCellOutput[];
  title: string;
  hash: string;
}): Promise<string> {
  const { node, outputs, title, hash } = options;
  const clone = node.cloneNode(true) as HTMLElement;
  Private.copyCanvases(node, clone);
  const widgetState = await Private.restoreOutputs(node, clone, outputs);
  const { common, themes } = Private.captureThemes();
  const response = await fetch(templateUrl);
  if (!response.ok) {
    throw new Error(`Failed to read the page template: ${response.status}`);
  }

  const styles = [
    '<style>',
    ...Private.css(common),
    'html, body { height: auto; overflow: auto; }',
    `body { background: ${Private.background(node)} !important; }`,
    '</style>',
    ...themes.map((theme, index) => Private.themeStyle(theme, !index))
  ];
  const scripts = widgetState
    ? [
        `<script src="${REQUIREJS_URL}"></script>`,
        `<script>require.config({ baseUrl: '${EMBED_DIR}' });</script>`,
        `<script src="${EMBED_DIR}embed-amd.js"></script>`,
        Private.script(WIDGET_STATE_MIMETYPE, widgetState)
      ]
    : [];

  const html = Private.readAttributes(document.documentElement);
  delete html.style;

  return Private.fill(await response.text(), {
    htmlAttributes: Private.attributes(html),
    hash,
    title: Private.escape(title),
    styles: styles.join('\n'),
    scripts: scripts.join('\n'),
    bodyAttributes: Private.attributes(themes[0].body),
    content: clone.outerHTML,
    themeScript: themes.length > 1 ? Private.themeScript(themes) : ''
  });
}

/**
 * The notebook hash in a page Specta saved, null if Specta didn't save it.
 */
export function readHtmlHash(content: string): string | null {
  const page = new DOMParser().parseFromString(content, 'text/html');
  return (
    page.querySelector('meta[name="specta-hash"]')?.getAttribute('content') ??
    null
  );
}

namespace Private {
  // A copied canvas is blank, so the copy gets an image of it
  export function copyCanvases(node: Element, clone: Element): void {
    const canvases = node.querySelectorAll('canvas');
    clone.querySelectorAll('canvas').forEach((canvas, index) => {
      const image = document.createElement('img');
      try {
        image.src = canvases[index].toDataURL();
      } catch (e) {
        return;
      }
      image.className = canvas.className;
      image.style.cssText = canvas.style.cssText;
      canvas.replaceWith(image);
    });
  }

  // Widgets and HTML outputs are put back as their source, to render again
  export async function restoreOutputs(
    node: Element,
    clone: Element,
    outputs: SpectaCellOutput[]
  ): Promise<IWidgetManagerState | null> {
    const rendered = Array.from(node.querySelectorAll('.jp-OutputArea-output'));
    const copies = clone.querySelectorAll('.jp-OutputArea-output');
    let widgetState: IWidgetManagerState | null = null;

    for (const el of outputs) {
      if (el.info.cellModel?.cell_type !== 'code') {
        continue;
      }
      const area = el.cellOutput as SimplifiedOutputArea;
      const outputModels = area.model.toJSON();
      outputModels.forEach((output, index) => {
        const renderer = area.widgets[index]?.node.querySelector(
          '.jp-OutputArea-output'
        );
        const copy = renderer && copies[rendered.indexOf(renderer)];
        if (!copy) {
          return;
        }
        const data = (output.data as Record<string, any>) ?? {};
        if (data[WIDGET_VIEW_MIMETYPE]) {
          copy.innerHTML = script(
            WIDGET_VIEW_MIMETYPE,
            data[WIDGET_VIEW_MIMETYPE]
          );
        } else if (
          area.rendermime.preferredMimeType(data, 'any') === 'text/html'
        ) {
          const html = data['text/html'];
          copy.innerHTML = Array.isArray(html) ? html.join('') : html;
        }
      });

      if (!widgetState) {
        widgetState = await collectWidgetState(area, outputModels);
      }
    }
    return widgetState;
  }

  export interface ITheme {
    name: 'light' | 'dark';
    rules: string[];
    body: Record<string, string>;
  }

  // The current theme, from the page, then JupyterLab's of the other kind
  export function captureThemes(): {
    common: CSSStyleSheet[];
    themes: ITheme[];
  } {
    const url = URLExt.join(
      PageConfig.getBaseUrl(),
      PageConfig.getOption('themesUrl')
    );
    const isTheme = (sheet: CSSStyleSheet) =>
      Boolean(sheet.href?.startsWith(`${url}/`));
    const sheets = Array.from(document.styleSheets);
    const common = sheets.filter(sheet => !isTheme(sheet));
    const light = document.body.dataset.jpThemeLight !== 'false';
    const themes: ITheme[] = [
      {
        name: light ? 'light' : 'dark',
        rules: [
          ...css(sheets.filter(isTheme)),
          `:root { ${document.documentElement.style.cssText} }`
        ],
        body: readAttributes(document.body)
      },
      // Only current theme is loaded, the other one comes with Specta
      {
        name: light ? 'dark' : 'light',
        rules: [light ? darkTheme : lightTheme],
        body: {
          'data-jp-theme-light': String(!light),
          'data-jp-theme-name': light ? 'JupyterLab Dark' : 'JupyterLab Light'
        }
      }
    ];
    return { common, themes };
  }

  // Only the saved theme shows until the page script picks one
  export function themeStyle(theme: ITheme, saved: boolean): string {
    const media = saved ? '' : ' media="not all"';
    return `<style data-theme="${theme.name}"${media}>\n${theme.rules.join('\n')}\n</style>`;
  }

  // Shows the theme the host asks for, like JupyterLite
  export function themeScript(themes: ITheme[]): string {
    const bodies: Record<string, Record<string, string>> = {};
    themes.forEach(theme => (bodies[theme.name] = theme.body));
    return `<script>(${followTheme})(${json(bodies)})</script>`;
  }

  // Runs in the page
  export function followTheme(
    bodies: Record<string, Record<string, string>>
  ): void {
    const show = (theme: string | null) => {
      if (!theme || !bodies[theme]) {
        return;
      }
      document
        .querySelectorAll<HTMLStyleElement>('style[data-theme]')
        .forEach(style => {
          style.media = style.dataset.theme === theme ? 'all' : 'not all';
        });
      for (const [name, value] of Object.entries(bodies[theme])) {
        document.body.setAttribute(name, value);
      }
    };
    show(new URLSearchParams(location.hash.slice(1)).get('theme'));
    window.addEventListener('message', event => {
      if (event.data?.type === 'THEME_CHANGED') {
        show(event.data.resolvedTheme);
      }
    });
  }

  export function css(sheets: CSSStyleSheet[]): string[] {
    const rules: CSSRule[] = [];
    for (const sheet of sheets) {
      try {
        rules.push(...Array.from(sheet.cssRules));
      } catch (e) {
        // Cross-origin stylesheet
      }
    }
    // @import rules (the theme fonts) are ignored unless first
    rules.sort(
      (a, b) =>
        Number(b instanceof CSSImportRule) - Number(a instanceof CSSImportRule)
    );
    return rules.map(rule => rule.cssText);
  }

  export function background(node: Element): string {
    let color = 'none';
    for (let el: Element | null = node; el; el = el.parentElement) {
      const value = getComputedStyle(el).backgroundColor;
      if (value !== 'rgba(0, 0, 0, 0)') {
        color = value;
        break;
      }
    }
    const probe = document.body.appendChild(document.createElement('div'));
    try {
      for (let i = 0; i < 5; i++) {
        const variable = `var(--jp-layout-color${i})`;
        probe.style.background = variable;
        if (getComputedStyle(probe).backgroundColor === color) {
          return variable;
        }
      }
    } finally {
      probe.remove();
    }
    return color;
  }

  export function readAttributes(element: Element): Record<string, string> {
    const values: Record<string, string> = {};
    for (const attr of Array.from(element.attributes)) {
      values[attr.name] = attr.value;
    }
    return values;
  }

  export function attributes(values: Record<string, string>): string {
    return Object.entries(values)
      .map(([name, value]) => ` ${name}="${escape(value)}"`)
      .join('');
  }

  export function escape(text: string): string {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Puts the values in the {{name}} slots of the template
  export function fill(
    template: string,
    values: Record<string, string>
  ): string {
    return template.replace(/{{(\w+)}}/g, (_, name) => values[name]);
  }

  export function script(type: string, data: unknown): string {
    return `<script type="${type}">${json(data)}</script>`;
  }

  export function json(data: unknown): string {
    // `</` would close the script tag early
    return JSON.stringify(data).replace(/<\//g, '<\\/');
  }
}
