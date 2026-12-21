import {
  ILabShell,
  JupyterFrontEnd,
  JupyterFrontEndPlugin
} from '@jupyterlab/application';
import {
  Dialog,
  ICommandPalette,
  IThemeManager,
  IWidgetTracker,
  showDialog,
  showErrorMessage,
  WidgetTracker
} from '@jupyterlab/apputils';
import { IEditorServices } from '@jupyterlab/codeeditor';
import { PageConfig, URLExt } from '@jupyterlab/coreutils';
import { IDocumentManager } from '@jupyterlab/docmanager';
import { IDefaultFileBrowser } from '@jupyterlab/filebrowser';
import { INotebookTracker, NotebookPanel } from '@jupyterlab/notebook';
import { IRenderMimeRegistry } from '@jupyterlab/rendermime';
import { IKernelSpecManager, KernelSpec } from '@jupyterlab/services';
import { ReadonlyPartialJSONObject } from '@lumino/coreutils';
import { Widget } from '@lumino/widgets';

import {
  ISpectaDocTracker,
  ISpectaLayoutRegistry,
  ISpectaShell,
  ISpectaTopbarWidget,
  ISpectaTopbarWidgetToken,
  ISpectaUiSwitcher,
  ISpectaUiSwitcherToken,
  ISpectaUrlFactory,
  ISpectaUrlFactoryToken,
  IUiOption
} from '../token';
import {
  createFileBrowser,
  hideAppLoadingIndicator,
  isSpectaApp,
  registerDocumentFactory,
  getSpectaDocInfo,
  openDocument
} from '../tool';
import { exportHtmlIcon } from '../components/icon/exportHtml';
import { NotebookSpectaDocWidget } from './widget';

const SAVE_HTML_COMMAND = 'specta:save-html';

const activate = (
  app: JupyterFrontEnd<ISpectaShell>,
  rendermime: IRenderMimeRegistry,
  tracker: INotebookTracker,
  editorServices: IEditorServices,
  contentFactory: NotebookPanel.IContentFactory,
  spectaLayoutRegistry: ISpectaLayoutRegistry,
  themeManager: IThemeManager,
  spectaTopbar: ISpectaTopbarWidget,
  kernelSpecManager: KernelSpec.IManager,
  uiSwitcher: ISpectaUiSwitcher | null
): IWidgetTracker => {
  const namespace = 'specta';
  const spectaTracker = new WidgetTracker<Widget>({ namespace });

  registerDocumentFactory({
    factoryName: 'specta',
    app,
    rendermime,
    tracker,
    editorServices,
    contentFactory,
    spectaTracker,
    spectaLayoutRegistry,
    themeManager,
    spectaTopbar,
    kernelSpecManager,
    uiSwitcher
  });

  return spectaTracker;
};

export const spectaDocument: JupyterFrontEndPlugin<
  IWidgetTracker,
  ISpectaShell
> = {
  id: 'specta:notebook-doc',
  autoStart: true,
  requires: [
    IRenderMimeRegistry,
    INotebookTracker,
    IEditorServices,
    NotebookPanel.IContentFactory,
    ISpectaLayoutRegistry,
    IThemeManager,
    ISpectaTopbarWidgetToken,
    IKernelSpecManager
  ],
  optional: [ISpectaUiSwitcherToken],
  activate,
  provides: ISpectaDocTracker
};

export const spectaUrlFactory: JupyterFrontEndPlugin<ISpectaUrlFactory> = {
  id: 'specta/application-extension:urlFactory',
  autoStart: true,
  provides: ISpectaUrlFactoryToken,
  activate: () => {
    const urlFactory = (path: string, ui = 'specta'): string => {
      const baseUrl = PageConfig.getBaseUrl();
      let appUrl = PageConfig.getOption('appUrl');
      if (!appUrl.endsWith('/')) {
        appUrl = `${appUrl}/`;
      }
      // Replace last segment of app URL with target UI
      // (e.g. /foo/specta/ to /foo/lab/)
      const parts = appUrl.split('/').filter(Boolean);
      if (parts.length > 0) {
        parts[parts.length - 1] = ui;
      } else {
        parts.push(ui);
      }
      const url = new URL(URLExt.join(baseUrl, '/' + parts.join('/') + '/'));
      // spectaOpener in lab mode reads 'specta-path'; specta app reads 'path'
      url.searchParams.set(ui === 'lab' ? 'specta-path' : 'path', path);
      const queries = PageConfig.getOption('query').split('&').filter(Boolean);
      queries.forEach(query => {
        const [key, value] = query.split('=');
        url.searchParams.set(key, value);
      });
      return url.toString();
    };
    return urlFactory;
  }
};

export const spectaUiSwitcher: JupyterFrontEndPlugin<ISpectaUiSwitcher> = {
  id: 'specta/application-extension:uiSwitcher',
  autoStart: true,
  requires: [ISpectaUrlFactoryToken],
  provides: ISpectaUiSwitcherToken,
  activate: (_app, urlFactory: ISpectaUrlFactory) => {
    const rawConfig = PageConfig.getOption('spectaConfig');
    const globalConfig = rawConfig ? JSON.parse(rawConfig) : {};
    const uis: IUiOption[] = globalConfig.uiSwitcherOptions ?? [
      { id: 'lab', label: 'JupyterLab' },
      { id: 'notebooks', label: 'Notebook' },
      { id: 'specta', label: 'Specta' }
    ];
    return {
      uis,
      switchTo: (path: string, ui: string) => {
        window.open(urlFactory(path, ui), '_blank');
      }
    };
  }
};

export const spectaOpener: JupyterFrontEndPlugin<void, ILabShell> = {
  id: 'specta/application-extension:opener',
  autoStart: true,
  requires: [
    IDocumentManager,
    IDefaultFileBrowser,
    ISpectaDocTracker,
    IKernelSpecManager
  ],
  optional: [ISpectaUrlFactoryToken],
  activate: async (
    app: JupyterFrontEnd<ILabShell>,
    docManager: IDocumentManager,
    defaultBrowser: IDefaultFileBrowser,
    tracker: IWidgetTracker,
    kernelSpecManager: KernelSpec.IManager,
    urlFactory: ISpectaUrlFactory | null
  ): Promise<void> => {
    const urlParams = new URLSearchParams(window.location.search);
    const noTree = urlParams.get('no-tree') === 'true';
    if (!isSpectaApp()) {
      // Not a specta app
      const path = urlParams.get('specta-path');

      if (!path) {
        return;
      }
      app.restored.then(async () => {
        const { isSpectaDoc, factory } = getSpectaDocInfo(path, app);
        if (isSpectaDoc) {
          openDocument(path, factory, docManager, app.shell);
        }
      });
      return;
    } else {
      //  Specta app
      const path = urlParams.get('path');
      if (!path) {
        if (!noTree) {
          const browser = createFileBrowser({ defaultBrowser, urlFactory });
          app.shell.add(browser, 'main', { rank: 100 });
        }
        hideAppLoadingIndicator();
      } else {
        app.restored.then(async () => {
          await new Promise(r => setTimeout(r, 100));
          await kernelSpecManager.ready;
          const { isSpectaDoc, factory } = getSpectaDocInfo(path, app);

          if (isSpectaDoc) {
            app.shell.addClass('specta-document-viewer');
            openDocument(path, factory, docManager, app.shell);
          } else {
            let count = 0;
            const tryOpen = () => {
              const widget = docManager.openOrReveal(path, 'default');
              if (widget) {
                app.shell.add(widget, 'main');
                hideAppLoadingIndicator();
              } else {
                count++;
                if (count > 10) {
                  console.error('Failed to open file', path);
                  const widget = new Widget();
                  widget.node.innerHTML = `<h2 style="text-align: center; margin-top: 200px;">Failed to open file ${path}</h2>`;
                  app.shell.add(widget, 'main');
                  hideAppLoadingIndicator();
                  return;
                }
                setTimeout(tryOpen, 100);
              }
            };
            tryOpen();
          }
        });
      }
    }
  }
};

export const spectaExportHtml: JupyterFrontEndPlugin<void> = {
  id: 'jupyter-specta:export-html',
  description: 'Export a notebook to an HTML page with Specta',
  autoStart: true,
  requires: [IDocumentManager, IDefaultFileBrowser, ISpectaDocTracker],
  optional: [ICommandPalette],
  activate: (
    app: JupyterFrontEnd,
    docManager: IDocumentManager,
    defaultBrowser: IDefaultFileBrowser,
    tracker: IWidgetTracker,
    palette: ICommandPalette | null
  ): void => {
    if (isSpectaApp()) {
      return;
    }
    // The file browser menu exports the selection, the toolbar and the
    // palette the document in front
    const exportPath = (args: ReadonlyPartialJSONObject) =>
      args.fromFileBrowser
        ? defaultBrowser.selectedItems().next().value?.path
        : app.shell.currentWidget
          ? docManager.contextForWidget(app.shell.currentWidget)?.path
          : undefined;
    app.commands.addCommand(SAVE_HTML_COMMAND, {
      label: 'Export to HTML',
      caption: 'Export to HTML',
      icon: exportHtmlIcon,
      isVisible: args => {
        const path = exportPath(args);
        return !!path && getSpectaDocInfo(path, app).isSpectaDoc;
      },
      execute: async args => {
        const path = exportPath(args);
        if (!path) {
          return;
        }
        const { factory } = getSpectaDocInfo(path, app);
        const widget = docManager.open(path, factory) as
          NotebookSpectaDocWidget | undefined;
        if (!widget) {
          return;
        }
        const overlay = new Widget();
        overlay.addClass('specta-export-overlay');
        const spinner = document.createElement('div');
        spinner.className = 'specta-loader';
        overlay.node.appendChild(spinner);
        const text = document.createElement('div');
        text.className = 'specta-loading-indicator-text';
        text.textContent = 'Exporting the notebook, please wait…';
        overlay.node.appendChild(text);
        try {
          Widget.attach(overlay, widget.node);
          const appWidget = await widget.appWidget;
          await appWidget.ready;
          const { status } = await appWidget.model.htmlStatus();
          if (status === 'not-specta') {
            overlay.hide();
            const response = await showDialog({
              title: 'Replace HTML file',
              body: 'The HTML file next to this notebook was not saved by Specta. Do you want to replace it?',
              buttons: [
                Dialog.cancelButton(),
                Dialog.warnButton({ label: 'Replace' })
              ]
            });
            if (!response.button.accept) {
              return;
            }
            overlay.show();
          }
          await appWidget.saveHtml();
        } catch (error) {
          void showErrorMessage('Failed to save the HTML page', error as Error);
          return;
        } finally {
          overlay.dispose();
          widget.close();
        }
        docManager.openOrReveal(`${path}.html`);
      }
    });
    app.contextMenu.addItem({
      command: SAVE_HTML_COMMAND,
      args: { fromFileBrowser: true },
      selector: '.jp-DirListing-item[data-isdir="false"]'
    });
    palette?.addItem({ command: SAVE_HTML_COMMAND, category: 'Specta' });
  }
};
