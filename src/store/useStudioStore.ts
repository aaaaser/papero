import { create } from 'zustand';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import type {
  OpenDocumentInfo,
  PasswordRequestState,
  PdfPageDimensions,
  RuntimeMode,
  ScrollRequest,
  SidebarTab,
  StudioNotice,
  ToolId,
  ZoomMode,
} from '@/src/types/pdf';
import {
  loadLocalPdfFile,
  PdfLoadError,
  type PasswordPromptReason,
} from '@/src/core/pdf-renderer/pdfjsClient';
import {
  parsePdfMetadata,
  parsePdfOutline,
  parseSinglePageDimensions,
} from '@/src/core/pdf-parser/metadataParser';
import { clampPageNumber, normalizeRotation } from '@/src/core/page-manager';
import { detectRuntimeMode } from '@/src/native/tauriBridge';

const MIN_ZOOM = 0.25;
const MAX_ZOOM = 4.0;
const ZOOM_STEP = 0.25;

let noticeCounter = 1;
let scrollNonce = 1;
let openRequestCounter = 1;
let pendingPasswordResolver: ((password: string | null) => void) | null = null;

function resolvePendingPassword(value: string | null): void {
  const resolver = pendingPasswordResolver;
  pendingPasswordResolver = null;
  resolver?.(value);
}

function areDimensionsEqual(a: PdfPageDimensions, b: PdfPageDimensions): boolean {
  return (
    a.widthPt === b.widthPt &&
    a.heightPt === b.heightPt &&
    a.nativeRotation === b.nativeRotation
  );
}

interface StudioState {
  runtimeMode: RuntimeMode;
  pdfProxy: PDFDocumentProxy | null;
  disposeDocument: (() => Promise<void>) | null;
  documentInfo: OpenDocumentInfo | null;
  isLoadingDocument: boolean;
  loadError: string | null;
  passwordRequest: PasswordRequestState | null;

  currentPage: number;
  scrollRequest: ScrollRequest | null;
  zoom: number;
  zoomMode: ZoomMode;
  viewRotation: number;
  activeTool: ToolId;

  sidebarOpen: boolean;
  sidebarTab: SidebarTab;
  propertiesOpen: boolean;
  shortcutsModalOpen: boolean;
  notice: StudioNotice | null;

  openFile: (file: File) => Promise<void>;
  submitPassword: (password: string) => void;
  cancelPassword: () => void;
  closeDocument: () => void;

  setCurrentPage: (page: number) => void;
  requestScrollToPage: (page: number) => void;
  clearScrollRequest: () => void;
  nextPage: () => void;
  previousPage: () => void;
  cachePageDimensions: (pageNumber: number, dimensions: PdfPageDimensions) => void;

  setZoom: (scale: number) => void;
  syncFitZoomDisplay: (scale: number) => void;
  zoomIn: () => void;
  zoomOut: () => void;
  setZoomMode: (mode: ZoomMode) => void;
  rotateView: (deltaDegrees: number) => void;
  resetView: () => void;

  setActiveTool: (tool: ToolId) => void;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  setSidebarTab: (tab: SidebarTab) => void;
  toggleProperties: () => void;
  setPropertiesOpen: (open: boolean) => void;
  setShortcutsModalOpen: (open: boolean) => void;
  showNotice: (tone: StudioNotice['tone'], message: string, detail?: string) => void;
  dismissNotice: () => void;
}

export const useStudioStore = create<StudioState>((set, get) => ({
  runtimeMode: detectRuntimeMode(),
  pdfProxy: null,
  disposeDocument: null,
  documentInfo: null,
  isLoadingDocument: false,
  loadError: null,
  passwordRequest: null,

  currentPage: 1,
  scrollRequest: null,
  zoom: 1,
  zoomMode: 'fit-width',
  viewRotation: 0,
  activeTool: 'select',

  sidebarOpen: true,
  sidebarTab: 'thumbnails',
  propertiesOpen: true,
  shortcutsModalOpen: false,
  notice: null,

  openFile: async (file: File) => {
    const isPdf =
      file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      set({
        loadError: 'Format file tidak didukung. Pilih dokumen berekstensi .pdf.',
        notice: {
          id: noticeCounter++,
          tone: 'error',
          message: 'Hanya file PDF (.pdf) yang dapat dibuka.',
        },
      });
      return;
    }

    // Batalkan permintaan password lama jika pengguna membuka file baru.
    resolvePendingPassword(null);
    const requestId = ++openRequestCounter;
    const previousDispose = get().disposeDocument;

    set({
      isLoadingDocument: true,
      loadError: null,
      passwordRequest: null,
    });

    const requestPassword = (reason: PasswordPromptReason): Promise<string | null> => {
      if (requestId !== openRequestCounter) {
        return Promise.resolve(null);
      }
      return new Promise<string | null>((resolve) => {
        pendingPasswordResolver = resolve;
        set({
          passwordRequest: {
            fileName: file.name,
            isIncorrectAttempt: reason === 'incorrect-password',
          },
        });
      });
    };

    try {
      const { proxy, pdfVersionFromHeader, wasPasswordProtected, dispose } =
        await loadLocalPdfFile(file, { onPassword: requestPassword });

      if (requestId !== openRequestCounter) {
        await dispose().catch(() => {});
        return;
      }

      // Ambil metadata, outline, dan dimensi halaman 1 saja agar pembukaan dokumen besar cepat.
      const [metadata, firstPageDimensions, outline] = await Promise.all([
        parsePdfMetadata(proxy, { pdfVersionFromHeader, wasPasswordProtected }),
        parseSinglePageDimensions(proxy, 1),
        parsePdfOutline(proxy),
      ]);

      if (requestId !== openRequestCounter) {
        await dispose().catch(() => {});
        return;
      }

      if (previousDispose) {
        await previousDispose().catch(() => {});
      }

      const info: OpenDocumentInfo = {
        id: `${file.name}-${Date.now()}`,
        fileName: file.name,
        fileSizeBytes: file.size,
        pageCount: proxy.numPages,
        loadedAt: new Date().toISOString(),
        sourcePath: null,
        metadata,
        defaultPageDimensions: firstPageDimensions,
        pageDimensions: { 1: firstPageDimensions },
        outline,
      };

      set({
        pdfProxy: proxy,
        disposeDocument: dispose,
        documentInfo: info,
        isLoadingDocument: false,
        loadError: null,
        passwordRequest: null,
        currentPage: 1,
        scrollRequest: null,
        viewRotation: 0,
        zoomMode: 'fit-width',
        zoom: 1,
        notice: {
          id: noticeCounter++,
          tone: 'info',
          message: `Dokumen dibuka secara lokal (${proxy.numPages} halaman).`,
        },
      });
    } catch (error) {
      if (requestId !== openRequestCounter) {
        return;
      }

      const isPasswordCancelled =
        error instanceof PdfLoadError && error.code === 'password-cancelled';
      const message =
        error instanceof Error ? error.message : 'Gagal membaca dokumen PDF lokal.';

      set({
        isLoadingDocument: false,
        passwordRequest: null,
        loadError: message,
        notice: {
          id: noticeCounter++,
          tone: isPasswordCancelled ? 'warning' : 'error',
          message: isPasswordCancelled
            ? 'Dokumen terproteksi kata sandi.'
            : 'Gagal membuka dokumen PDF.',
          detail: message,
        },
      });
    }
  },

  submitPassword: (password: string) => {
    set({ passwordRequest: null });
    resolvePendingPassword(password);
  },

  cancelPassword: () => {
    set({ passwordRequest: null });
    resolvePendingPassword(null);
  },

  closeDocument: () => {
    openRequestCounter += 1;
    resolvePendingPassword(null);
    const dispose = get().disposeDocument;
    if (dispose) {
      void dispose().catch(() => {});
    }
    set({
      pdfProxy: null,
      disposeDocument: null,
      documentInfo: null,
      isLoadingDocument: false,
      passwordRequest: null,
      currentPage: 1,
      scrollRequest: null,
      zoom: 1,
      zoomMode: 'fit-width',
      viewRotation: 0,
      loadError: null,
      activeTool: 'select',
    });
  },

  setCurrentPage: (page: number) => {
    const { documentInfo, currentPage } = get();
    if (!documentInfo) return;
    const clamped = clampPageNumber(page, documentInfo.pageCount);
    if (clamped !== currentPage) {
      set({ currentPage: clamped });
    }
  },

  requestScrollToPage: (page: number) => {
    const { documentInfo } = get();
    if (!documentInfo) return;
    const clamped = clampPageNumber(page, documentInfo.pageCount);
    set({
      currentPage: clamped,
      scrollRequest: { pageNumber: clamped, nonce: scrollNonce++ },
    });
  },

  clearScrollRequest: () => set({ scrollRequest: null }),

  nextPage: () => {
    const { currentPage, documentInfo } = get();
    if (!documentInfo) return;
    const next = clampPageNumber(currentPage + 1, documentInfo.pageCount);
    if (next === currentPage) return;
    set({
      currentPage: next,
      scrollRequest: { pageNumber: next, nonce: scrollNonce++ },
    });
  },

  previousPage: () => {
    const { currentPage, documentInfo } = get();
    if (!documentInfo) return;
    const prev = clampPageNumber(currentPage - 1, documentInfo.pageCount);
    if (prev === currentPage) return;
    set({
      currentPage: prev,
      scrollRequest: { pageNumber: prev, nonce: scrollNonce++ },
    });
  },

  cachePageDimensions: (pageNumber: number, dimensions: PdfPageDimensions) => {
    const info = get().documentInfo;
    if (!info) return;
    const existing = info.pageDimensions[pageNumber];
    if (existing && areDimensionsEqual(existing, dimensions)) {
      return;
    }
    set({
      documentInfo: {
        ...info,
        pageDimensions: {
          ...info.pageDimensions,
          [pageNumber]: dimensions,
        },
      },
    });
  },

  setZoom: (scale: number) => {
    const clamped = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number(scale.toFixed(2))));
    set({ zoom: clamped, zoomMode: 'custom' });
  },

  syncFitZoomDisplay: (scale: number) => {
    const rounded = Number(scale.toFixed(2));
    if (Math.abs(rounded - get().zoom) >= 0.01) {
      set({ zoom: rounded });
    }
  },

  zoomIn: () => {
    const { zoom } = get();
    const clamped = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number((zoom + ZOOM_STEP).toFixed(2))));
    set({ zoom: clamped, zoomMode: 'custom' });
  },

  zoomOut: () => {
    const { zoom } = get();
    const clamped = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number((zoom - ZOOM_STEP).toFixed(2))));
    set({ zoom: clamped, zoomMode: 'custom' });
  },

  setZoomMode: (mode: ZoomMode) => set({ zoomMode: mode }),

  rotateView: (deltaDegrees: number) => {
    set((state) => ({
      viewRotation: normalizeRotation(state.viewRotation + deltaDegrees),
    }));
  },

  resetView: () => set({ zoom: 1, zoomMode: 'fit-width', viewRotation: 0 }),

  setActiveTool: (tool: ToolId) => set({ activeTool: tool }),

  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setSidebarOpen: (open: boolean) => set({ sidebarOpen: open }),
  setSidebarTab: (tab: SidebarTab) => set({ sidebarTab: tab }),

  toggleProperties: () => set((state) => ({ propertiesOpen: !state.propertiesOpen })),
  setPropertiesOpen: (open: boolean) => set({ propertiesOpen: open }),
  setShortcutsModalOpen: (open: boolean) => set({ shortcutsModalOpen: open }),

  showNotice: (tone, message, detail) =>
    set({
      notice: {
        id: noticeCounter++,
        tone,
        message,
        detail,
      },
    }),

  dismissNotice: () => set({ notice: null }),
}));
