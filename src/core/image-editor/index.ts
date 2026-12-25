/**
 * Kontrak arsitektur modul Image Editor.
 * Sisip, ganti, crop, dan kompresi gambar PDF akan diproses secara lokal oleh Rust PDF engine.
 */
export interface ImagePlacementOptions {
  pageNumber: number;
  xPt: number;
  yPt: number;
  widthPt: number;
  heightPt: number;
}

export const imageEditorModule = {
  availability: 'planned' as const,
  name: 'Image Editor',
  engine: 'Rust PDF Engine',
  description: 'Penyisipan, penggantian, dan penataan objek gambar di dalam halaman PDF.',

  async insertImage(_file: File, _placement: ImagePlacementOptions): Promise<never> {
    throw new Error('Modul Image Editor belum tersedia pada tahap fondasi.');
  },
};
