/**
 * Kontrak arsitektur modul Export Engine.
 * Ekspor ulang dokumen yang dimodifikasi, optimasi ukuran, dan konversi ke gambar/PDF-A
 * akan dihubungkan ke Rust PDF engine.
 */
export type ExportFormat = 'pdf' | 'png' | 'jpeg';

export interface ExportOptions {
  format: ExportFormat;
  dpi?: number;
  compressImages?: boolean;
}

export const exportEngineModule = {
  availability: 'planned' as const,
  name: 'Export Engine',
  engine: 'Rust PDF Engine',
  description: 'Simpan ulang PDF teroptimasi serta ekspor halaman ke format gambar lokal.',

  async exportDocument(_options: ExportOptions): Promise<never> {
    throw new Error('Ekspor dokumen yang telah diedit belum tersedia pada tahap fondasi.');
  },
};
