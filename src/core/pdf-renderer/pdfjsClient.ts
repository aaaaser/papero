import * as pdfjsLib from 'pdfjs-dist';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

let workerConfigured = false;

export function ensurePdfWorker(): void {
  if (!workerConfigured) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
    workerConfigured = true;
  }
}

export interface LoadedPdfResult {
  proxy: PDFDocumentProxy;
  rawBytes: Uint8Array;
  dispose: () => Promise<void>;
}

/**
 * Memuat file PDF lokal sepenuhnya di memori tanpa unggah ke server.
 */
export async function loadLocalPdfFile(file: File): Promise<LoadedPdfResult> {
  ensurePdfWorker();

  const arrayBuffer = await file.arrayBuffer();
  const rawBytes = new Uint8Array(arrayBuffer);

  // Salin buffer agar PDF.js worker tidak me-detach rawBytes yang mungkin dipakai ulang.
  const workerBuffer = rawBytes.slice();

  const loadingTask = pdfjsLib.getDocument({
    data: workerBuffer,
    useSystemFonts: true,
  });

  const proxy = await loadingTask.promise;
  return {
    proxy,
    rawBytes,
    dispose: () => loadingTask.destroy(),
  };
}

export function detectPdfVersionFromBytes(bytes: Uint8Array): string | null {
  const headerLength = Math.min(bytes.length, 32);
  let header = '';
  for (let i = 0; i < headerLength; i += 1) {
    header += String.fromCharCode(bytes[i]);
  }
  const match = header.match(/%PDF-(\d+\.\d+)/);
  return match ? match[1] : null;
}

export type { PDFDocumentProxy };
