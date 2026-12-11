import { useState } from 'react';
import { Banner, Button, Flex, withConfiguration } from '@pega/cosmos-react-core';

type PConnect = {
  getValue: (propertyName: string) => unknown;
  getContextName?: () => string | null;
};

export type PegaEASADownloadPDFProps = {
  getPConnect: () => PConnect;
  dataPage?: string;
  documentIdProperty?: string;
  referenceKey?: string;
  applicationName?: string;
  buttonLabel?: string;
};

type DownloadPdfPage = {
  PDFContent?: string;
  pyStream?: string;
  PDFFileName?: string;
  pyFileName?: string;
  PDFName?: string;
};

function isBlank(value: unknown): boolean {
  return value == null || String(value).trim() === '';
}

function firstText(...values: unknown[]): string | undefined {
  for (const value of values) {
    if (!isBlank(value)) {
      return String(value).trim();
    }
  }
  return undefined;
}

function resolveBoundValue(pConnect: PConnect, configured: unknown): string | undefined {
  if (isBlank(configured)) {
    return undefined;
  }
  const text = String(configured).trim();
  if (text.startsWith('.')) {
    return firstText(pConnect.getValue(text));
  }
  return text;
}

function downloadPdf(bytes: Uint8Array, filename: string): void {
  const blob = new Blob([bytes], { type: 'application/pdf' });
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(objectUrl);
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function PegaEASADownloadPDF(props: PegaEASADownloadPDFProps) {
  const {
    getPConnect,
    dataPage = 'D_DownloadPDF',
    documentIdProperty = '.DocumentID',
    referenceKey,
    applicationName,
    buttonLabel = 'Generate PDF'
  } = props;

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onGenerate = async () => {
    if (busy) {
      return;
    }

    setError(null);
    const pConnect = getPConnect();
    const documentId = pConnect.getValue(documentIdProperty);

    if (isBlank(documentId)) {
      setError('DocumentID is missing. Set the document ID on the work page before generating a PDF.');
      return;
    }

    const resolvedReferenceKey = resolveBoundValue(pConnect, referenceKey);
    if (isBlank(resolvedReferenceKey)) {
      setError(
        'ReferenceKey is missing. Bind a reference key from the open instance before generating a PDF.'
      );
      return;
    }

    // Widget identity only. File resolution (including last-issued / "active") is DP logic.
    const context = typeof pConnect.getContextName === 'function' ? pConnect.getContextName() : null;

    setBusy(true);
    try {
      const response = (await window.PCore.getDataPageUtils().getPageDataAsync(
        dataPage,
        context ?? null,
        {
          DocumentID: documentId,
          ReferenceKey: resolvedReferenceKey,
          ApplicationName: applicationName
        },
        { invalidateCache: true }
      )) as DownloadPdfPage;

      const stream = firstText(response?.PDFContent, response?.pyStream);
      if (!stream) {
        setError('The data page returned an empty PDF stream. No PDF was generated.');
        return;
      }

      const bytes = base64ToUint8Array(stream);
      const filename = firstText(response?.PDFFileName, response?.pyFileName, response?.PDFName) || 'document.pdf';
      downloadPdf(bytes, filename);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate the PDF.';
      setError(message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Flex container={{ direction: 'column', gap: 1 }}>
      {error ? <Banner variant="urgent" messages={[error]} /> : null}
      <Button variant="primary" onClick={onGenerate} loading={busy} disabled={busy}>
        {buttonLabel}
      </Button>
    </Flex>
  );
}

export default withConfiguration(PegaEASADownloadPDF);
