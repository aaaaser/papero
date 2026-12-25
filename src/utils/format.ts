export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(2)} MB`;
  return `${(mb / 1024).toFixed(2)} GB`;
}

export function formatPdfDate(raw: string | null): string | null {
  if (!raw) return null;
  // Format standar PDF: D:YYYYMMDDHHmmSS...
  const match = raw.match(/D:(\d{4})(\d{2})(\d{2})(?:(\d{2})(\d{2}))?/);
  if (!match) return raw;
  const [, year, month, day, hour, minute] = match;
  if (hour && minute) {
    return `${day}/${month}/${year} ${hour}:${minute}`;
  }
  return `${day}/${month}/${year}`;
}

export function getPaperSizeLabel(widthMm: number, heightMm: number): string | null {
  const short = Math.min(widthMm, heightMm);
  const long = Math.max(widthMm, heightMm);
  const orientation = widthMm > heightMm ? 'Lanskap' : 'Potret';

  const matches = (targetShort: number, targetLong: number) =>
    Math.abs(short - targetShort) <= 3 && Math.abs(long - targetLong) <= 3;

  if (matches(210, 297)) return `A4 · ${orientation}`;
  if (matches(148, 210)) return `A5 · ${orientation}`;
  if (matches(297, 420)) return `A3 · ${orientation}`;
  if (matches(215.9, 279.4)) return `Letter · ${orientation}`;
  if (matches(215.9, 355.6)) return `Legal · ${orientation}`;

  return orientation;
}
