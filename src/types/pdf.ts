export type RuntimeMode = 'tauri' | 'web';

export type SidebarTab = 'thumbnails' | 'outline' | 'annotations';

export type ZoomMode = 'custom' | 'fit-width' | 'fit-page';

export type ToolId =
  | 'select'
  | 'hand'
  | 'edit-text'
  | 'add-text'
  | 'edit-image'
  | 'highlight'
  | 'comment'
  | 'draw'
  | 'signature'
  | 'redact'
  | 'ocr'
  | 'organize-pages';

export type ModuleAvailability = 'available' | 'planned';

export interface ToolDefinition {
  id: ToolId;
  label: string;
  shortLabel: string;
  group: 'navigation' | 'content' | 'annotation' | 'pages' | 'security';
  availability: ModuleAvailability;
  shortcut?: string;
  description: string;
  targetEngine: 'pdfjs' | 'rust-engine' | 'ocr-module';
}

export interface PdfMetadataInfo {
  title: string | null;
  author: string | null;
  subject: string | null;
  keywords: string | null;
  creator: string | null;
  producer: string | null;
  creationDate: string | null;
  modificationDate: string | null;
  pdfVersion: string | null;
  isEncrypted: boolean;
}

export interface PdfPageDimensions {
  widthPt: number;
  heightPt: number;
  widthMm: number;
  heightMm: number;
  nativeRotation: number;
}

export interface PdfOutlineNode {
  id: string;
  title: string;
  pageNumber: number | null;
  children: PdfOutlineNode[];
}

export interface OpenDocumentInfo {
  id: string;
  fileName: string;
  fileSizeBytes: number;
  pageCount: number;
  loadedAt: string;
  sourcePath: string | null;
  metadata: PdfMetadataInfo;
  pageDimensions: PdfPageDimensions[];
  outline: PdfOutlineNode[];
}

export interface StudioNotice {
  id: number;
  tone: 'info' | 'warning' | 'error';
  message: string;
  detail?: string;
}

export interface ModuleCapabilityStatus {
  id: string;
  name: string;
  availability: ModuleAvailability;
  engine: string;
  note: string;
}
