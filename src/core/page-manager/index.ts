/**
 * Modul Page Manager.
 * Rotasi tampilan pratinjau sudah tersedia secara lokal; mutasi struktur halaman
 * (gabung, pisah, hapus, urut ulang permanen) akan dihubungkan ke Rust PDF engine.
 */
export function normalizeRotation(degrees: number): number {
  const normalized = degrees % 360;
  return normalized < 0 ? normalized + 360 : normalized;
}

export function clampPageNumber(page: number, pageCount: number): number {
  if (pageCount <= 0) return 1;
  return Math.max(1, Math.min(pageCount, Math.floor(page)));
}

export const pageManagerModule = {
  availability: 'planned' as const,
  name: 'Page Manager',
  engine: 'Rust PDF Engine',
  description: 'Pengurutan ulang, penghapusan, penyisipan, split, dan merge halaman permanen.',

  async deletePages(_pageNumbers: number[]): Promise<never> {
    throw new Error('Manipulasi hapus halaman permanen belum tersedia pada tahap fondasi.');
  },

  async reorderPages(_newOrder: number[]): Promise<never> {
    throw new Error('Pengurutan ulang halaman permanen belum tersedia pada tahap fondasi.');
  },

  async mergePdfFiles(_paths: string[]): Promise<never> {
    throw new Error('Penggabungan dokumen PDF belum tersedia pada tahap fondasi.');
  },
};
