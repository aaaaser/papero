import type { RuntimeMode } from '@/src/types/pdf';

interface TauriInternals {
  invoke: <T>(command: string, args?: Record<string, unknown>) => Promise<T>;
}

declare global {
  interface Window {
    __TAURI_INTERNALS__?: TauriInternals;
  }
}

export interface NativeAppInfo {
  name: string;
  version: string;
  platform: string;
  engineStatus: string;
}

export function detectRuntimeMode(): RuntimeMode {
  if (typeof window !== 'undefined' && window.__TAURI_INTERNALS__?.invoke) {
    return 'tauri';
  }
  return 'web';
}

export function isTauriRuntime(): boolean {
  return detectRuntimeMode() === 'tauri';
}

async function invokeNative<T>(command: string, args?: Record<string, unknown>): Promise<T> {
  const invoke = window.__TAURI_INTERNALS__?.invoke;
  if (!invoke) {
    throw new Error(
      `Perintah native "${command}" hanya tersedia saat PDF Studio dijalankan melalui Tauri 2 desktop.`
    );
  }
  return invoke<T>(command, args);
}

/**
 * Jembatan IPC bertipe ke perintah Rust di src-tauri/src/commands/document.rs.
 * Menggunakan __TAURI_INTERNALS__ secara langsung untuk menjaga ukuran bundle tetap ringan.
 */
export const tauriBridge = {
  getRuntimeMode: detectRuntimeMode,

  async getAppInfo(): Promise<NativeAppInfo> {
    return invokeNative<NativeAppInfo>('get_app_info');
  },

  async inspectPdfHeader(path: string): Promise<{ version: string; fileSizeBytes: number }> {
    return invokeNative<{ version: string; fileSizeBytes: number }>('inspect_pdf_header', { path });
  },

  async saveDocument(_targetPath: string): Promise<never> {
    throw new Error('Fungsi simpan dokumen via Rust PDF engine belum diimplementasikan.');
  },

  async mergeDocuments(_paths: string[], _outputPath: string): Promise<never> {
    throw new Error('Fungsi gabung PDF via Rust PDF engine belum diimplementasikan.');
  },

  async runOcr(_pageNumber: number): Promise<never> {
    throw new Error('Modul OCR lokal belum diimplementasikan.');
  },
};
