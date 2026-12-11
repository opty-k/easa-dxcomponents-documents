/**
 * PCore / PConnect mocks for Storybook, DX Component Builder, local preview, and tests.
 * No Infinity server is required.
 */

export const MOCK_PDF_BYTES = '%PDF-1.1\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF';

export function encodePdf(bytes: string = MOCK_PDF_BYTES): string {
  return btoa(bytes);
}

export const mockDownloadPdfPage = {
  PDFContent: encodePdf(),
  PDFFileName: 'EASA-Document.pdf'
};

export type MockPConnectOptions = {
  documentId?: unknown;
  referenceKey?: unknown;
  contextName?: string | null;
  documentIdProperty?: string;
  referenceKeyProperty?: string;
};

export function createMockPConnect(options: MockPConnectOptions = {}) {
  const {
    documentId = 'DOC-1001',
    referenceKey = 'CASE-1001',
    contextName = 'app/primary_1',
    documentIdProperty = '.DocumentID',
    referenceKeyProperty = '.pzInsKey'
  } = options;

  return {
    getValue: (propertyName: string) => {
      if (propertyName === documentIdProperty || propertyName === '.DocumentID' || propertyName === 'DocumentID') {
        return documentId;
      }
      if (
        propertyName === referenceKeyProperty ||
        propertyName === '.pzInsKey' ||
        propertyName === 'ReferenceKey' ||
        propertyName === '.ReferenceKey'
      ) {
        return referenceKey;
      }
      return undefined;
    },
    getContextName: () => contextName
  };
}

export function createMockGetPageDataAsync(response: Record<string, unknown> = mockDownloadPdfPage) {
  return async (
  ) => response;
}

export function installPCore(
  getPageDataAsync: (
    dataPageName: string,
    context: string | null,
    parameters?: Record<string, unknown>,
    options?: { invalidateCache?: boolean }
  ) => Promise<Record<string, unknown>> = createMockGetPageDataAsync()
) {
  window.PCore = {
    getDataPageUtils: () => ({
      getPageDataAsync
    })
  };
  return getPageDataAsync;
}
