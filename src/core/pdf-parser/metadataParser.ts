import type { PDFDocumentProxy } from 'pdfjs-dist';
import type {
  OpenDocumentInfo,
  PdfMetadataInfo,
  PdfOutlineNode,
  PdfPageDimensions,
} from '@/src/types/pdf';
import { extractDimensionsFromPage } from '@/src/core/pdf-renderer/renderService';

function toNullableString(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export interface ParseMetadataOptions {
  pdfVersionFromHeader: string | null;
  wasPasswordProtected: boolean;
}

/**
 * Mengekstrak metadata dokumen secara aman dari PDF.js tanpa menuntut pembacaan seluruh halaman.
 */
export async function parsePdfMetadata(
  pdfDocument: PDFDocumentProxy,
  options: ParseMetadataOptions
): Promise<PdfMetadataInfo> {
  const { pdfVersionFromHeader, wasPasswordProtected } = options;

  try {
    const { info } = await pdfDocument.getMetadata();
    const record = (info ?? {}) as Record<string, unknown>;
    const encryptFilter = toNullableString(record.EncryptFilterName);
    const hasEncryptFlag = Boolean(record.IsEncrypted);

    return {
      title: toNullableString(record.Title),
      author: toNullableString(record.Author),
      subject: toNullableString(record.Subject),
      keywords: toNullableString(record.Keywords),
      creator: toNullableString(record.Creator),
      producer: toNullableString(record.Producer),
      creationDate: toNullableString(record.CreationDate),
      modificationDate: toNullableString(record.ModDate),
      pdfVersion: toNullableString(record.PDFFormatVersion) ?? pdfVersionFromHeader,
      isEncrypted: wasPasswordProtected || encryptFilter !== null || hasEncryptFlag,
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
      pdfVersion: pdfVersionFromHeader,
      isEncrypted: wasPasswordProtected,
    };
  }
}

/**
 * Membaca dimensi satu halaman PDF secara on-demand agar pembukaan dokumen besar tetap cepat.
 */
export async function parseSinglePageDimensions(
  pdfDocument: PDFDocumentProxy,
  pageNumber: number
): Promise<PdfPageDimensions> {
  const page = await pdfDocument.getPage(pageNumber);
  return extractDimensionsFromPage(page);
}

/**
 * Helper aman untuk mengambil dimensi halaman aktif (dengan fallback ke halaman pertama).
 */
export function getResolvedPageDimensions(
  documentInfo: OpenDocumentInfo | null,
  pageNumber: number
): PdfPageDimensions | null {
  if (!documentInfo) return null;
  return documentInfo.pageDimensions[pageNumber] ?? documentInfo.defaultPageDimensions;
}

type RawOutlineItem = {
  title?: string;
  dest?: string | unknown[] | null;
  items?: RawOutlineItem[];
};

async function resolveOutlinePageNumber(
  pdfDocument: PDFDocumentProxy,
  dest: string | unknown[] | null | undefined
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
  prefix: string,
  depth = 0
): Promise<PdfOutlineNode[]> {
  // Batasi kedalaman rekursi agar dokumen rusak/outline melingkar tidak memicu stack overflow.
  if (depth > 16) return [];

  const nodes: PdfOutlineNode[] = [];
  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    if (!item || typeof item !== 'object') continue;
    const id = `${prefix}-${i}`;
    const pageNumber = await resolveOutlinePageNumber(pdfDocument, item.dest);
    const children =
      Array.isArray(item.items) && item.items.length > 0
        ? await convertOutlineItems(pdfDocument, item.items, id, depth + 1)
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
    if (!Array.isArray(raw) || raw.length === 0) return [];
    return await convertOutlineItems(pdfDocument, raw, 'outline');
  } catch {
    return [];
  }
}
