import type { PDFDocumentProxy, PDFPageProxy, RenderTask } from 'pdfjs-dist';
import type { PdfPageDimensions } from '@/src/types/pdf';

const PT_TO_MM = 25.4 / 72;

// Ref-count render aktif per halaman agar page.cleanup() hanya dijalankan ketika
// tidak ada canvas (workspace maupun thumbnail) yang sedang memakai halaman tersebut.
const activeRenderCounts = new WeakMap<PDFDocumentProxy, Map<number, number>>();
const cachedPageProxies = new WeakMap<PDFDocumentProxy, Map<number, PDFPageProxy>>();

function incrementRenderCount(doc: PDFDocumentProxy, pageNumber: number): void {
  let map = activeRenderCounts.get(doc);
  if (!map) {
    map = new Map<number, number>();
    activeRenderCounts.set(doc, map);
  }
  map.set(pageNumber, (map.get(pageNumber) ?? 0) + 1);
}

function decrementRenderCount(doc: PDFDocumentProxy, pageNumber: number): number {
  const map = activeRenderCounts.get(doc);
  if (!map) return 0;
  const next = Math.max(0, (map.get(pageNumber) ?? 1) - 1);
  if (next === 0) {
    map.delete(pageNumber);
  } else {
    map.set(pageNumber, next);
  }
  return next;
}

function rememberPageProxy(
  doc: PDFDocumentProxy,
  pageNumber: number,
  page: PDFPageProxy
): void {
  let map = cachedPageProxies.get(doc);
  if (!map) {
    map = new Map<number, PDFPageProxy>();
    cachedPageProxies.set(doc, map);
  }
  map.set(pageNumber, page);
}

export function normalizePageRotation(degrees: number): number {
  const normalized = degrees % 360;
  return normalized < 0 ? normalized + 360 : normalized;
}

export function isRenderCancelledError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const name = 'name' in error ? String((error as { name: unknown }).name) : '';
  return name === 'RenderingCancelledException' || name === 'AbortException';
}

export function releaseCanvasMemory(canvas: HTMLCanvasElement | null): void {
  if (!canvas) return;
  if (canvas.width !== 0 || canvas.height !== 0) {
    canvas.width = 0;
    canvas.height = 0;
  }
  canvas.style.width = '';
  canvas.style.height = '';
}

/**
 * Membersihkan resource operator/gambar internal PDF.js untuk halaman tertentu
 * hanya jika tidak ada render aktif pada halaman tersebut.
 */
export function releasePageResources(
  pdfDocument: PDFDocumentProxy,
  pageNumber: number
): void {
  const count = activeRenderCounts.get(pdfDocument)?.get(pageNumber) ?? 0;
  if (count > 0) return;

  const page = cachedPageProxies.get(pdfDocument)?.get(pageNumber);
  if (!page) return;

  try {
    page.cleanup();
  } catch {
    // Abaikan jika dokumen sedang dihancurkan saat cleanup dipanggil.
  }
}

export function extractDimensionsFromPage(page: PDFPageProxy): PdfPageDimensions {
  const viewport = page.getViewport({ scale: 1 });
  const widthPt = Number(viewport.width.toFixed(2));
  const heightPt = Number(viewport.height.toFixed(2));

  return {
    widthPt,
    heightPt,
    widthMm: Number((widthPt * PT_TO_MM).toFixed(1)),
    heightMm: Number((heightPt * PT_TO_MM).toFixed(1)),
    nativeRotation: normalizePageRotation(page.rotate),
  };
}

export interface RenderPageOptions {
  pdfDocument: PDFDocumentProxy;
  pageNumber: number;
  canvas: HTMLCanvasElement;
  scale: number;
  rotationOffset?: number;
  maxPixelRatio?: number;
  onPageMetrics?: (dimensions: PdfPageDimensions) => void;
}

export interface PageRenderHandle {
  task: Promise<void>;
  cancel: () => void;
}

/**
 * Merender satu halaman PDF ke elemen HTMLCanvasElement menggunakan PDF.js.
 * Rasio piksel dibatasi (default 2x) demi keseimbangan performa dan penggunaan RAM.
 */
export function startPageRender(options: RenderPageOptions): PageRenderHandle {
  const {
    pdfDocument,
    pageNumber,
    canvas,
    scale,
    rotationOffset = 0,
    maxPixelRatio = 2,
    onPageMetrics,
  } = options;

  let cancelled = false;
  let activeRenderTask: RenderTask | null = null;
  let counted = false;

  const releaseCount = () => {
    if (counted) {
      counted = false;
      decrementRenderCount(pdfDocument, pageNumber);
    }
  };

  const task = (async () => {
    if (cancelled) return;

    incrementRenderCount(pdfDocument, pageNumber);
    counted = true;

    try {
      const page = await pdfDocument.getPage(pageNumber);
      if (cancelled || page.destroyed) return;

      rememberPageProxy(pdfDocument, pageNumber, page);
      onPageMetrics?.(extractDimensionsFromPage(page));

      const totalRotation = normalizePageRotation(page.rotate + rotationOffset);
      const viewport = page.getViewport({ scale, rotation: totalRotation });
      const deviceRatio = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
      const pixelRatio = Math.min(deviceRatio, maxPixelRatio);

      const targetWidth = Math.max(1, Math.floor(viewport.width * pixelRatio));
      const targetHeight = Math.max(1, Math.floor(viewport.height * pixelRatio));

      if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
        canvas.width = targetWidth;
        canvas.height = targetHeight;
      }

      canvas.style.width = `${Math.floor(viewport.width)}px`;
      canvas.style.height = `${Math.floor(viewport.height)}px`;

      const context = canvas.getContext('2d', { alpha: false });
      if (!context || cancelled) return;

      context.save();
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, targetWidth, targetHeight);
      context.restore();

      const transform = pixelRatio !== 1 ? [pixelRatio, 0, 0, pixelRatio, 0, 0] : undefined;

      activeRenderTask = page.render({
        canvas,
        viewport,
        transform,
        background: '#ffffff',
      });

      await activeRenderTask.promise;
    } finally {
      activeRenderTask = null;
      releaseCount();
    }
  })();

  return {
    task,
    cancel: () => {
      cancelled = true;
      if (activeRenderTask) {
        try {
          activeRenderTask.cancel();
        } catch {
          // Abaikan error saat pembatalan task render yang sudah selesai/dibatalkan.
        }
      }
    },
  };
}
