import type { PDFDocumentProxy } from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

type PdfjsModule = typeof import('pdfjs-dist');

let pdfjsModulePromise: Promise<PdfjsModule> | null = null;
let workerConfigured = false;

/**
 * Memuat modul pdfjs-dist secara dinamis agar chunk awal aplikasi tetap ringan.
 */
export async function loadPdfjsModule(): Promise<PdfjsModule> {
  if (!pdfjsModulePromise) {
    pdfjsModulePromise = import('pdfjs-dist');
  }
  const pdfjsLib = await pdfjsModulePromise;
  if (!workerConfigured) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
    workerConfigured = true;
  }
  return pdfjsLib;
}

function getLocalAssetUrl(subdir: 'cmaps' | 'standard_fonts' | 'wasm'): string {
  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}pdfjs/${subdir}/`;
}

export type PasswordPromptReason = 'need-password' | 'incorrect-password';

export interface LoadPdfOptions {
  onPassword?: (reason: PasswordPromptReason) => Promise<string | null>;
}

export interface LoadedPdfResult {
  proxy: PDFDocumentProxy;
  pdfVersionFromHeader: string | null;
  wasPasswordProtected: boolean;
  dispose: () => Promise<void>;
}

export class PdfLoadError extends Error {
  readonly code: 'invalid' | 'password-cancelled' | 'corrupted' | 'unknown';

  constructor(
    code: PdfLoadError['code'],
    message: string,
    cause?: unknown
  ) {
    super(message, cause !== undefined ? { cause } : undefined);
    this.name = 'PdfLoadError';
    this.code = code;
  }
}

export function detectPdfVersionFromBytes(bytes: Uint8Array): string | null {
  const headerLength = Math.min(bytes.length, 64);
  let header = '';
  for (let i = 0; i < headerLength; i += 1) {
    header += String.fromCharCode(bytes[i]);
  }
  const match = header.match(/%PDF-(\d+\.\d+)/);
  return match ? match[1] : null;
}

async function readPdfHeaderVersion(file: File): Promise<string | null> {
  const slice = file.slice(0, 64);
  const headerBuffer = await slice.arrayBuffer();
  return detectPdfVersionFromBytes(new Uint8Array(headerBuffer));
}

function classifyLoadError(error: unknown): PdfLoadError {
  if (error instanceof PdfLoadError) {
    return error;
  }

  const name =
    typeof error === 'object' && error !== null && 'name' in error
      ? String((error as { name: unknown }).name)
      : '';
  const message =
    error instanceof Error ? error.message : String(error ?? 'Error tidak diketahui');

  if (name === 'PasswordException') {
    return new PdfLoadError(
      'password-cancelled',
      'Dokumen PDF dilindungi kata sandi dan tidak dapat dibuka tanpa kata sandi yang benar.',
      error
    );
  }

  if (
    name === 'InvalidPDFException' ||
    /invalid pdf|no pdf header|missing pdf/i.test(message)
  ) {
    return new PdfLoadError(
      'invalid',
      'Struktur file PDF tidak valid atau file telah rusak.',
      error
    );
  }

  if (name === 'FormatError' || /corrupt|unexpected end/i.test(message)) {
    return new PdfLoadError(
      'corrupted',
      'Isi dokumen PDF rusak atau tidak sesuai spesifikasi.',
      error
    );
  }

  return new PdfLoadError(
    'unknown',
    message || 'Gagal membaca dokumen PDF lokal.',
    error
  );
}

/**
 * Memuat file PDF lokal sepenuhnya di memori tanpa duplikasi buffer file dan
 * tanpa mengunggah data ke server.
 */
export async function loadLocalPdfFile(
  file: File,
  options: LoadPdfOptions = {}
): Promise<LoadedPdfResult> {
  const pdfjsLib = await loadPdfjsModule();

  // Baca header secara terpisah (64 byte) agar tidak perlu menyalin seluruh ArrayBuffer di RAM.
  const [pdfVersionFromHeader, arrayBuffer] = await Promise.all([
    readPdfHeaderVersion(file),
    file.arrayBuffer(),
  ]);

  if (arrayBuffer.byteLength === 0) {
    throw new PdfLoadError('invalid', 'File PDF kosong (0 byte).');
  }

  const data = new Uint8Array(arrayBuffer);
  let wasPasswordProtected = false;
  let cancelledByUser = false;

  const loadingTask = pdfjsLib.getDocument({
    data,
    useSystemFonts: true,
    cMapUrl: getLocalAssetUrl('cmaps'),
    cMapPacked: true,
    standardFontDataUrl: getLocalAssetUrl('standard_fonts'),
    wasmUrl: getLocalAssetUrl('wasm'),
  });

  if (options.onPassword) {
    const promptFn = options.onPassword;
    loadingTask.onPassword = (
      updatePassword: (password: string) => void,
      reason: number
    ) => {
      wasPasswordProtected = true;
      const mappedReason: PasswordPromptReason =
        reason === pdfjsLib.PasswordResponses.INCORRECT_PASSWORD
          ? 'incorrect-password'
          : 'need-password';

      void promptFn(mappedReason)
        .then((password) => {
          if (password === null) {
            cancelledByUser = true;
            void loadingTask.destroy();
            return;
          }
          updatePassword(password);
        })
        .catch(() => {
          cancelledByUser = true;
          void loadingTask.destroy();
        });
    };
  }

  try {
    const proxy = await loadingTask.promise;
    return {
      proxy,
      pdfVersionFromHeader,
      wasPasswordProtected,
      dispose: () => loadingTask.destroy(),
    };
  } catch (error) {
    await loadingTask.destroy().catch(() => {});
    if (cancelledByUser) {
      throw new PdfLoadError(
        'password-cancelled',
        'Pembukaan dokumen terproteksi kata sandi dibatalkan.'
      );
    }
    throw classifyLoadError(error);
  }
}

export type { PDFDocumentProxy };
