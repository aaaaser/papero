import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist';

export interface RenderPageOptions {
  pdfDocument: PDFDocumentProxy;
  pageNumber: number;
  canvas: HTMLCanvasElement;
  scale: number;
  rotationOffset?: number;
  maxPixelRatio?: number;
}

/**
 * Merender satu halaman PDF ke elemen HTMLCanvasElement menggunakan PDF.js.
 * Rasio piksel dibatasi (default 2x) demi keseimbangan performa dan penggunaan RAM.
 */
export function startPageRender(options: RenderPageOptions): {
  task: Promise<void>;
  cancel: () => void;
} {
  const {
    pdfDocument,
    pageNumber,
    canvas,
    scale,
    rotationOffset = 0,
    maxPixelRatio = 2,
  } = options;

  let cancelled = false;
  let activeRenderTask: RenderTask | null = null;

  const task = (async () => {
    const page = await pdfDocument.getPage(pageNumber);
    if (cancelled) return;

    const totalRotation = (page.rotate + rotationOffset) % 360;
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
  })();

  return {
    task,
    cancel: () => {
      cancelled = true;
      if (activeRenderTask) {
        try {
          activeRenderTask.cancel();
        } catch {
          // Abaikan error pembatalan render ketika pengguna mengganti zoom/halaman cepat.
        }
      }
    },
  };
}
