import { create } from 'zustand';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import type {
  OpenDocumentInfo,
  RuntimeMode,
  SidebarTab,
  StudioNotice,
  ToolId,
  ZoomMode,
} from '@/src/types/pdf';
import { loadLocalPdfFile } from '@/src/core/pdf-renderer/pdfjsClient';
import {
  parsePageDimensions,
  parsePdfMetadata,
  parsePdfOutline,
} from '@/src/core/pdf-parser/metadataParser';
import { clampPageNumber, normalizeRotation } from '@/src/core/page-manager';
import { detectRuntimeMode } from '@/src/native/tauriBridge';

const MIN_ZOOM = 0.25;
const MAX_ZOOM = 4.0;
const ZOOM_STEP = 0.25;

let noticeCounter = 1;

interface StudioState {
  runtimeMode: RuntimeMode;
  pdfProxy: PDFDocumentProxy | null;
  disposeDocument: (() => Promise<void>) | null;
  documentInfo: OpenDocumentInfo | null;
  isLoadingDocument: boolean;
  loadError: string | null;

  currentPage: number;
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
  closeDocument: () => void;
  setCurrentPage: (page: number) => void;
  nextPage: () => void;
  previousPage: () => void;

  setZoom: (scale: number) => void;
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

  currentPage: 1,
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

    const previousDispose = get().disposeDocument;
    set({ isLoadingDocument: true, loadError: null });

    try {
      const { proxy, rawBytes, dispose } = await loadLocalPdfFile(file);
      const [metadata, pageDimensions, outline] = await Promise.all([
        parsePdfMetadata(proxy, rawBytes),
        parsePageDimensions(proxy),
        parsePdfOutline(proxy),
      ]);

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
        pageDimensions,
        outline,
      };

      set({
        pdfProxy: proxy,
        disposeDocument: dispose,
        documentInfo: info,
        isLoadingDocument: false,
        loadError: null,
        currentPage: 1,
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
      const message =
        error instanceof Error ? error.message : 'Gagal membaca dokumen PDF lokal.';
      set({
        isLoadingDocument: false,
        loadError: message,
        notice: {
          id: noticeCounter++,
          tone: 'error',
          message: 'Gagal membuka dokumen PDF.',
          detail: message,
        },
      });
    }
  },

  closeDocument: () => {
    const dispose = get().disposeDocument;
    if (dispose) {
      void dispose().catch(() => {});
    }
    set({
      pdfProxy: null,
      disposeDocument: null,
      documentInfo: null,
      currentPage: 1,
      zoom: 1,
      zoomMode: 'fit-width',
      viewRotation: 0,
      loadError: null,
      activeTool: 'select',
    });
  },

  setCurrentPage: (page: number) => {
    const total = get().documentInfo?.pageCount ?? 0;
    if (total === 0) return;
    set({ currentPage: clampPageNumber(page, total) });
  },

  nextPage: () => {
    const { currentPage, documentInfo } = get();
    if (!documentInfo) return;
    const next = clampPageNumber(currentPage + 1, documentInfo.pageCount);
    set({ currentPage: next });
    document.getElementById(`pdf-page-${next}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  },

  previousPage: () => {
    const { currentPage, documentInfo } = get();
    if (!documentInfo) return;
    const prev = clampPageNumber(currentPage - 1, documentInfo.pageCount);
    set({ currentPage: prev });
    document.getElementById(`pdf-page-${prev}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  },

  setZoom: (scale: number) => {
    const clamped = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number(scale.toFixed(2))));
    set({ zoom: clamped, zoomMode: 'custom' });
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
