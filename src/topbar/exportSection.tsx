import React, { useCallback, useEffect, useState } from 'react';

import { IAppWidget, ISpectaHtmlStatus } from '../token';
import { showDialog, showErrorMessage, Dialog } from '@jupyterlab/apputils';
import { formatTimestamp, StatusLine } from './staticRenderingSection';

export const ExportSection = (props: {
  spectaWidget: IAppWidget;
  setOutsideClickDisabled?: (value: boolean) => void;
}) => {
  const { setOutsideClickDisabled, spectaWidget } = props;
  const model = spectaWidget.model;
  const [htmlStatus, setHtmlStatus] = useState<ISpectaHtmlStatus>();
  const [savingHtml, setSavingHtml] = useState(false);
  const status = htmlStatus?.status;
  const canDelete = status === 'in-sync' || status === 'out-of-sync';
  const canSave = !savingHtml && status !== undefined;

  const readHtmlStatus = useCallback(async () => {
    setHtmlStatus(await model.htmlStatus());
  }, [model]);

  useEffect(() => {
    readHtmlStatus();
    model.snapshotChanged.connect(readHtmlStatus);
    return () => {
      model.snapshotChanged.disconnect(readHtmlStatus);
    };
  }, [model, readHtmlStatus]);

  const askConfirmation = useCallback(
    async (options: Parameters<typeof showDialog>[0]) => {
      setOutsideClickDisabled?.(true);
      try {
        const response = await showDialog(options);
        return response.button.accept === true;
      } finally {
        setOutsideClickDisabled?.(false);
      }
    },
    [setOutsideClickDisabled]
  );

  const deleteHtml = useCallback(async () => {
    if (!canDelete) {
      return;
    }
    const confirmed = await askConfirmation({
      title: 'Delete HTML page',
      body: 'Do you want to delete the HTML page of this notebook?',
      buttons: [Dialog.cancelButton(), Dialog.warnButton({ label: 'Delete' })]
    });
    if (!confirmed) {
      return;
    }
    try {
      await model.deleteHtmlFile();
    } catch (error) {
      void showErrorMessage('Failed to delete the HTML page', error as Error);
    }
    await readHtmlStatus();
  }, [model, canDelete, askConfirmation, readHtmlStatus]);

  const saveHtml = useCallback(async () => {
    if (!canSave) {
      return;
    }
    if (status === 'not-specta') {
      const confirmed = await askConfirmation({
        title: 'Replace HTML file',
        body: 'The HTML file next to this notebook was not saved by Specta. Do you want to replace it?',
        buttons: [
          Dialog.cancelButton(),
          Dialog.warnButton({ label: 'Replace' })
        ]
      });
      if (!confirmed) {
        return;
      }
    }
    setSavingHtml(true);
    try {
      await spectaWidget.saveHtml();
    } catch (error) {
      void showErrorMessage('Failed to save the HTML page', error as Error);
    } finally {
      setSavingHtml(false);
    }
    await readHtmlStatus();
  }, [spectaWidget, canSave, status, askConfirmation, readHtmlStatus]);

  return (
    <div>
      <label htmlFor="">
        <b>Export</b>
      </label>
      <div
        style={{
          marginBottom: '12px',
          display: 'flex',
          gap: '2px',
          flexDirection: 'column'
        }}
      >
        {htmlStatus?.lastModified && (
          <StatusLine>
            Last HTML page:{' '}
            {formatTimestamp(Date.parse(htmlStatus.lastModified))}
          </StatusLine>
        )}
        {status === 'not-exist' && <StatusLine>No HTML page found</StatusLine>}
        {status === 'out-of-sync' && (
          <StatusLine>HTML page is out of sync with the notebook</StatusLine>
        )}
        {status === 'not-specta' && (
          <StatusLine>The HTML file was not saved by Specta</StatusLine>
        )}

        <div
          style={{
            gap: '8px',
            flexDirection: 'row',
            marginBottom: '4px',
            display: 'flex'
          }}
        >
          <button
            className="jp-mod-styled jp-mod-warn"
            onClick={deleteHtml}
            disabled={!canDelete}
            style={{
              cursor: canDelete ? 'pointer' : 'not-allowed',
              flex: 1,
              opacity: canDelete ? 1 : 0.5
            }}
          >
            Delete page
          </button>
          <button
            className="jp-mod-styled jp-mod-accept"
            onClick={saveHtml}
            style={{
              cursor: canSave ? 'pointer' : 'not-allowed',
              flex: 1,
              opacity: canSave ? 1 : 0.5
            }}
            disabled={!canSave}
          >
            {savingHtml ? 'Saving...' : 'Save HTML page'}
          </button>
        </div>
      </div>
    </div>
  );
};
