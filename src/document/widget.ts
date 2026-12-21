import { IEditorMimeTypeService } from '@jupyterlab/codeeditor';
import { DocumentWidget } from '@jupyterlab/docregistry';
import {
  INotebookModel,
  INotebookTracker,
  NotebookPanel
} from '@jupyterlab/notebook';
import { IRenderMimeRegistry } from '@jupyterlab/rendermime';
import { ServiceManager } from '@jupyterlab/services';
import { PromiseDelegate } from '@lumino/coreutils';
import { Widget } from '@lumino/widgets';

import { IAppWidget } from '../token';

export interface ISpectaOptions {
  manager: ServiceManager;
  rendermime: IRenderMimeRegistry;
  tracker: INotebookTracker;
  contentFactory: NotebookPanel.IContentFactory;
  mimeTypeService: IEditorMimeTypeService;
}

export class NotebookSpectaDocWidget extends DocumentWidget<
  Widget,
  INotebookModel
> {
  constructor(options: DocumentWidget.IOptions<Widget, INotebookModel>) {
    super(options);
  }

  get appWidget(): Promise<IAppWidget> {
    return this._appWidget.promise;
  }

  setAppWidget(appWidget: IAppWidget): void {
    this._appWidget.resolve(appWidget);
  }

  dispose(): void {
    this.content.dispose();
    super.dispose();
  }

  private _appWidget = new PromiseDelegate<IAppWidget>();
}
