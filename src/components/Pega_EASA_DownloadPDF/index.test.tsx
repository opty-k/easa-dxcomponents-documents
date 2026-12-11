import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PegaEASADownloadPDF } from './index';
import { createMockPConnect, encodePdf, installPCore, mockDownloadPdfPage } from './mock';

function mockAnchorDownload() {
  const createObjectURL = jest.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-pdf');
  jest.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
  const click = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
  createObjectURL.mockClear();
  click.mockClear();
  return { click, createObjectURL };
}

function lastFilename(click: jest.SpyInstance): string | undefined {
  const anchors = click.mock.instances as HTMLAnchorElement[];
  return anchors[anchors.length - 1]?.download;
}

describe('Pega_EASA_DownloadPDF', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('click calls getPageDataAsync on D_DownloadPDF with DocumentID, ReferenceKey, and ApplicationName', async () => {
    const getPageDataAsync = jest.fn().mockResolvedValue(mockDownloadPdfPage);
    installPCore(getPageDataAsync);
    const { click, createObjectURL } = mockAnchorDownload();

    render(
      <PegaEASADownloadPDF
        getPConnect={() =>
          createMockPConnect({ documentId: 'DOC-42', referenceKey: 'CASE-99', contextName: 'app/primary_1' })
        }
        referenceKey=".pzInsKey"
        applicationName="EASA"
      />
    );

    await userEvent.click(screen.getByRole('button', { name: 'Generate PDF' }));

    await waitFor(() => {
      expect(getPageDataAsync).toHaveBeenCalledTimes(1);
    });
    expect(getPageDataAsync).toHaveBeenCalledWith(
      'D_DownloadPDF',
      'app/primary_1',
      { DocumentID: 'DOC-42', ReferenceKey: 'CASE-99', ApplicationName: 'EASA' },
      { invalidateCache: true }
    );
    await waitFor(() => {
      expect(click).toHaveBeenCalledTimes(1);
    });
    expect(createObjectURL.mock.calls[0][0].type).toBe('application/pdf');
    expect(lastFilename(click)).toBe('EASA-Document.pdf');
  });

  test('ReferenceKey is enough: download proceeds without Constellation open-case context', async () => {
    const getPageDataAsync = jest.fn().mockResolvedValue(mockDownloadPdfPage);
    installPCore(getPageDataAsync);
    const { click } = mockAnchorDownload();

    render(
      <PegaEASADownloadPDF
        getPConnect={() =>
          createMockPConnect({ documentId: 'TPL-CERT', referenceKey: 'DATA-ENTITY-123', contextName: null })
        }
        referenceKey=".pzInsKey"
      />
    );

    await userEvent.click(screen.getByRole('button', { name: 'Generate PDF' }));

    await waitFor(() => {
      expect(getPageDataAsync).toHaveBeenCalledTimes(1);
    });
    expect(getPageDataAsync).toHaveBeenCalledWith(
      'D_DownloadPDF',
      null,
      { DocumentID: 'TPL-CERT', ReferenceKey: 'DATA-ENTITY-123', ApplicationName: undefined },
      { invalidateCache: true }
    );
    await waitFor(() => {
      expect(click).toHaveBeenCalledTimes(1);
    });
  });

  test('literal ReferenceKey is passed through without getValue', async () => {
    const getPageDataAsync = jest.fn().mockResolvedValue(mockDownloadPdfPage);
    installPCore(getPageDataAsync);
    mockAnchorDownload();

    render(
      <PegaEASADownloadPDF
        getPConnect={() => createMockPConnect({ documentId: 'TPL-CERT', referenceKey: 'IGNORED-BOUND-VALUE' })}
        referenceKey="DATA-ENTITY-LITERAL"
      />
    );

    await userEvent.click(screen.getByRole('button', { name: 'Generate PDF' }));

    await waitFor(() => {
      expect(getPageDataAsync).toHaveBeenCalledWith(
        'D_DownloadPDF',
        'app/primary_1',
        { DocumentID: 'TPL-CERT', ReferenceKey: 'DATA-ENTITY-LITERAL', ApplicationName: undefined },
        { invalidateCache: true }
      );
    });
  });

  test('stream is PDFContent then pyStream', async () => {
    const content = encodePdf('PDF-CONTENT');
    const stream = encodePdf('PDF-STREAM');
    const getPageDataAsync = jest
      .fn()
      .mockResolvedValueOnce({
        PDFContent: content,
        pyStream: stream,
        PDFFileName: 'content.pdf'
      })
      .mockResolvedValueOnce({
        PDFContent: '',
        pyStream: stream,
        PDFFileName: 'stream.pdf'
      });
    installPCore(getPageDataAsync);
    mockAnchorDownload();
    const atobSpy = jest.spyOn(window, 'atob');

    render(<PegaEASADownloadPDF getPConnect={() => createMockPConnect()} referenceKey=".pzInsKey" />);
    const button = screen.getByRole('button', { name: 'Generate PDF' });

    await userEvent.click(button);
    await waitFor(() => {
      expect(atobSpy).toHaveBeenCalledWith(content);
    });

    atobSpy.mockClear();
    await userEvent.click(button);
    await waitFor(() => {
      expect(atobSpy).toHaveBeenCalledWith(stream);
    });
    expect(atobSpy).not.toHaveBeenCalledWith(content);
  });

  test('filename is PDFFileName then pyFileName then PDFName', async () => {
    const pdf = encodePdf();
    const getPageDataAsync = jest
      .fn()
      .mockResolvedValueOnce({
        PDFContent: pdf,
        PDFFileName: 'from-data-class.pdf',
        pyFileName: 'from-pystream.pdf',
        PDFName: 'from-param.pdf'
      })
      .mockResolvedValueOnce({
        PDFContent: pdf,
        pyFileName: 'from-pystream.pdf',
        PDFName: 'from-param.pdf'
      })
      .mockResolvedValueOnce({
        PDFContent: pdf,
        PDFName: 'from-param.pdf'
      });
    installPCore(getPageDataAsync);
    const { click } = mockAnchorDownload();

    render(<PegaEASADownloadPDF getPConnect={() => createMockPConnect()} referenceKey=".pzInsKey" />);
    const button = screen.getByRole('button', { name: 'Generate PDF' });

    await userEvent.click(button);
    await waitFor(() => expect(click).toHaveBeenCalledTimes(1));
    expect(lastFilename(click)).toBe('from-data-class.pdf');

    await userEvent.click(button);
    await waitFor(() => expect(click).toHaveBeenCalledTimes(2));
    expect(lastFilename(click)).toBe('from-pystream.pdf');

    await userEvent.click(button);
    await waitFor(() => expect(click).toHaveBeenCalledTimes(3));
    expect(lastFilename(click)).toBe('from-param.pdf');
  });

  test('empty DocumentID shows Cosmos error and does not download', async () => {
    const getPageDataAsync = jest.fn();
    installPCore(getPageDataAsync);
    const { click, createObjectURL } = mockAnchorDownload();

    render(
      <PegaEASADownloadPDF
        getPConnect={() => createMockPConnect({ documentId: '', referenceKey: 'CASE-1001' })}
        referenceKey=".pzInsKey"
      />
    );
    await userEvent.click(screen.getByRole('button', { name: 'Generate PDF' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('DocumentID is missing');
    expect(getPageDataAsync).not.toHaveBeenCalled();
    expect(click).not.toHaveBeenCalled();
    expect(createObjectURL).not.toHaveBeenCalled();
  });

  test('empty ReferenceKey shows Cosmos error and does not download (no open-case fallback)', async () => {
    const getPageDataAsync = jest.fn();
    installPCore(getPageDataAsync);
    const { click, createObjectURL } = mockAnchorDownload();

    render(
      <PegaEASADownloadPDF
        getPConnect={() => createMockPConnect({ documentId: 'DOC-42', referenceKey: '', contextName: 'app/primary_1' })}
        referenceKey=".pzInsKey"
      />
    );
    await userEvent.click(screen.getByRole('button', { name: 'Generate PDF' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('ReferenceKey is missing');
    expect(getPageDataAsync).not.toHaveBeenCalled();
    expect(click).not.toHaveBeenCalled();
    expect(createObjectURL).not.toHaveBeenCalled();
  });

  test('omitted ReferenceKey config does not scrape pConnect pzInsKey', async () => {
    const getPageDataAsync = jest.fn();
    installPCore(getPageDataAsync);

    render(
      <PegaEASADownloadPDF
        getPConnect={() =>
          createMockPConnect({ documentId: 'DOC-42', referenceKey: 'CASE-SHOULD-NOT-BE-USED', contextName: 'app/primary_1' })
        }
      />
    );
    await userEvent.click(screen.getByRole('button', { name: 'Generate PDF' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('ReferenceKey is missing');
    expect(getPageDataAsync).not.toHaveBeenCalled();
  });

  test('empty stream shows Cosmos error and does not download', async () => {
    const getPageDataAsync = jest.fn().mockResolvedValue({
      PDFContent: '',
      pyStream: '',
      PDFFileName: 'empty.pdf'
    });
    installPCore(getPageDataAsync);
    const { click, createObjectURL } = mockAnchorDownload();

    render(<PegaEASADownloadPDF getPConnect={() => createMockPConnect()} referenceKey=".pzInsKey" />);
    await userEvent.click(screen.getByRole('button', { name: 'Generate PDF' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('empty PDF stream');
    expect(click).not.toHaveBeenCalled();
    expect(createObjectURL).not.toHaveBeenCalled();
  });

  test('button is busy and disabled while fetching', async () => {
    let resolvePage: (value: typeof mockDownloadPdfPage) => void = () => undefined;
    installPCore(
      jest.fn(
        () =>
          new Promise((resolve) => {
            resolvePage = resolve;
          })
      )
    );
    mockAnchorDownload();

    render(<PegaEASADownloadPDF getPConnect={() => createMockPConnect()} referenceKey=".pzInsKey" />);
    const button = screen.getByRole('button', { name: 'Generate PDF' });
    fireEvent.click(button);

    await waitFor(() => {
      expect(button).toBeDisabled();
      expect(button).toHaveAttribute('aria-busy', 'true');
    });

    resolvePage(mockDownloadPdfPage);

    await waitFor(() => {
      expect(button).not.toBeDisabled();
      expect(button).toHaveAttribute('aria-busy', 'false');
    });
  });
});
