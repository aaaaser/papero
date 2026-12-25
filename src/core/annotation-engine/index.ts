/**
 * Kontrak arsitektur modul Annotation Engine.
 * Mendukung highlight, komentar, coretan bebas, dan tanda tangan sesuai spesifikasi PDF.
 */
export type AnnotationType = 'highlight' | 'underline' | 'note' | 'freehand' | 'signature';

export interface PdfAnnotationDraft {
  id: string;
  pageNumber: number;
  type: AnnotationType;
  author: string;
  content: string;
  createdAt: string;
}

export const annotationEngineModule = {
  availability: 'planned' as const,
  name: 'Annotation Engine',
  engine: 'PDF.js Overlay + Rust Writer',
  description: 'Sorotan teks, catatan komentar, gambar bebas, dan tanda tangan lokal.',

  async saveAnnotation(_draft: PdfAnnotationDraft): Promise<never> {
    throw new Error('Penyimpanan anotasi ke file PDF belum tersedia pada tahap fondasi.');
  },
};
