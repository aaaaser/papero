import type { PDFDocumentProxy } from 'pdfjs-dist';
import type { PdfMetadataInfo, PdfOutlineNode, PdfPageDimensions } from '@/src/types/pdf';
import { detectPdfVersionFromBytes } from '@/src/core/pdf-renderer/pdfjsClient';

const PT_TO_MM = 25.4 / 72;

function toNullableString(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export async function parsePdfMetadata(
  pdfDocument: PDFDocumentProxy,
  rawBytes: Uint8Array
): Promise<PdfMetadataInfo> {
  const version = detectPdfVersionFromBytes(rawBytes);

  try {
    const { info } = await pdfDocument.getMetadata();
    const record = (info ?? {}) as Record<string, unknown>;

    return {
      title: toNullableString(record.Title),
      author: toNullableString(record.Author),
      subject: toNullableString(record.Subject),
      keywords: toNullableString(record.Keywords),
      creator: toNullableString(record.Creator),
      producer: toNullableString(record.Producer),
      creationDate: toNullableString(record.CreationDate),
      modificationDate: toNullableString(record.ModDate),
      pdfVersion: toNullableString(record.PDFFormatVersion) ?? version,
      isEncrypted: Boolean(record.IsAcroFormPresent === undefined ? false : record.EncryptFilterName),
    };
  } catch {
    return {
      title: null,
      author: null,
      subject: null,
      keywords: null,
      creator: null,
      producer: null,
      creationDate: null,
      modificationDate: null,
      pdfVersion: version,
      isEncrypted: false,
    };
  }
}

export async function parsePageDimensions(
  pdfDocument: PDFDocumentProxy
): Promise<PdfPageDimensions[]> {
  const results: PdfPageDimensions[] = [];

  for (let pageNumber = 1; pageNumber <= pdfDocument.numPages; pageNumber += 1) {
    const page = await pdfDocument.getPage(pageNumber);
    const viewport = page.getViewport({ scale: 1 });
    const widthPt = Number(viewport.width.toFixed(2));
    const heightPt = Number(viewport.height.toFixed(2));

    results.push({
      widthPt,
      heightPt,
      widthMm: Number((widthPt * PT_TO_MM).toFixed(1)),
      heightMm: Number((heightPt * PT_TO_MM).toFixed(1)),
      nativeRotation: page.rotate,
    });
  }

  return results;
}

type RawOutlineItem = {
  title: string;
  dest: string | unknown[] | null;
  items?: RawOutlineItem[];
};

async function resolveOutlinePageNumber(
  pdfDocument: PDFDocumentProxy,
  dest: string | unknown[] | null
): Promise<number | null> {
  if (!dest) return null;
  try {
    const explicitDest =
      typeof dest === 'string' ? await pdfDocument.getDestination(dest) : dest;
    if (!Array.isArray(explicitDest) || !explicitDest[0]) return null;
    const pageRef = explicitDest[0] as Parameters<PDFDocumentProxy['getPageIndex']>[0];
    const index = await pdfDocument.getPageIndex(pageRef);
    return index + 1;
  } catch {
    return null;
  }
}

async function convertOutlineItems(
  pdfDocument: PDFDocumentProxy,
  items: RawOutlineItem[],
  prefix: string
): Promise<PdfOutlineNode[]> {
  const nodes: PdfOutlineNode[] = [];

  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    const id = `${prefix}-${i}`;
    const pageNumber = await resolveOutlinePageNumber(pdfDocument, item.dest);
    const children =
      item.items && item.items.length > 0
        ? await convertOutlineItems(pdfDocument, item.items, id)
        : [];

    nodes.push({
      id,
      title: item.title?.trim() || 'Tanpa judul',
      pageNumber,
      children,
    });
  }

  return nodes;
}

export async function parsePdfOutline(pdfDocument: PDFDocumentProxy): Promise<PdfOutlineNode[]> {
  try {
    const raw = (await pdfDocument.getOutline()) as RawOutlineItem[] | null;
    if (!raw || raw.length === 0) return [];
    return await convertOutlineItems(pdfDocument, raw, 'outline');
  } catch {
    return [];
  }
}
