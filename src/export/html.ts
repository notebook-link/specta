import { PageConfig, URLExt } from '@jupyterlab/coreutils';
import { SimplifiedOutputArea } from '@jupyterlab/outputarea';

import template from '../../src/export/page.html.tpl';
import widgetsTemplate from '../../src/export/widgets.html.tpl';
import darkTheme from '../../style/themes/dark.raw.css';
import lightTheme from '../../style/themes/light.raw.css';
import type { SpectaCellOutput } from '../specta_cell_output';
import {
  collectWidgetState,
  IWidgetManagerState,
  WIDGET_VIEW_MIMETYPE
} from '../snapshot';

// Where the page loads its scripts and fonts from, an npm CDN
const DEFAULT_CDN_URL = 'https://cdn.jsdelivr.net/npm/';

/**
 * Turn a rendered Specta view into an HTML page.
 */
export async function renderHtml(options: {
  node: HTMLElement;
  outputs: SpectaCellOutput[];
  title: string;
  hash: string;
  cdnUrl?: string;
}): Promise<string> {
  const { node, outputs, title, hash } = options;
  const cdn = options.cdnUrl ?? DEFAULT_CDN_URL;
  const clone = node.cloneNode(true) as HTMLElement;
  Private.copyCanvases(node, clone);
  const widgetState = await Private.restoreOutputs(node, clone, outputs);
  const { common, themes } = Private.captureThemes();
  const [saved, other] = themes;

  const scripts = widgetState
    ? Private.fill(widgetsTemplate, {
        cdn,
        widgetState: Private.json(widgetState)
      })
    : '';

  const html = Private.readAttributes(document.documentElement);
  delete html.style;

  // JupyterLab's base styles, the fonts among them, only apply inside it
  const body = { ...saved.body };
  body.class = body.class
    ? `${body.class} jp-ThemedContainer`
    : 'jp-ThemedContainer';

  return Private.fill(template, {
    htmlAttributes: Private.attributes(html),
    hash,
    cdn,
    title: Private.escape(title),
    styles: Private.css(common).join('\n'),
    background: Private.background(node),
    savedTheme: saved.name,
    savedThemeRules: saved.rules.join('\n'),
    otherTheme: other.name,
    otherThemeRules: other.rules.join('\n'),
    scripts,
    bodyAttributes: Private.attributes(body),
    content: clone.outerHTML,
    themes: Private.json(Private.themeBodies(themes))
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

  // The body attributes of each theme, for the page script to switch to
  export function themeBodies(
    themes: ITheme[]
  ): Record<string, Record<string, string>> {
    const bodies: Record<string, Record<string, string>> = {};
    themes.forEach(theme => (bodies[theme.name] = theme.body));
    return bodies;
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
    return rules.filter(rule => !isMathJaxFont(rule)).map(rule => rule.cssText);
  }

  // The page template has the MathJax fonts, from the CDN
  export function isMathJaxFont(rule: CSSRule): boolean {
    return (
      rule instanceof CSSFontFaceRule &&
      /^["']?MJX/.test(rule.style.getPropertyValue('font-family'))
    );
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
