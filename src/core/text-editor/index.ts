/**
 * Kontrak arsitektur modul Text Editor.
 * Edit teks asli PDF akan diimplementasikan di atas Rust PDF engine (content stream parser/writer).
 */
export interface TextBlockRef {
  pageNumber: number;
  blockId: string;
  text: string;
  fontName: string;
  fontSizePt: number;
}

export const textEditorModule = {
  availability: 'planned' as const,
  name: 'Text Editor',
  engine: 'Rust PDF Engine',
  description: 'Pengeditan dan penambahan teks langsung ke content stream PDF.',

  async updateTextBlock(_block: TextBlockRef, _newText: string): Promise<never> {
    throw new Error('Modul Text Editor belum tersedia pada tahap fondasi.');
  },
};
