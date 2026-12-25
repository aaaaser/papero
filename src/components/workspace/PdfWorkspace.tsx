import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type PointerEvent,
} from 'react';
import { Loader2 } from 'lucide-react';
import { useStudioStore } from '@/src/store/useStudioStore';
import { EmptyWorkspace } from '@/src/components/workspace/EmptyWorkspace';
import { PdfPageCanvas } from '@/src/components/workspace/PdfPageCanvas';
import { getResolvedPageDimensions } from '@/src/core/pdf-parser/metadataParser';
import { normalizePageRotation } from '@/src/core/pdf-renderer/renderService';

interface PdfWorkspaceProps {
  onOpenFileClick: () => void;
}

export function PdfWorkspace({ onOpenFileClick }: PdfWorkspaceProps) {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const visibilityMapRef = useRef<Map<number, number>>(new Map());
  const panStateRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    scrollLeft: number;
    scrollTop: number;
  }>({ active: false, startX: 0, startY: 0, scrollLeft: 0, scrollTop: 0 });

  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [containerSize, setContainerSize] = useState({ width: 800, height: 600 });

  const pdfProxy = useStudioStore((s) => s.pdfProxy);
  const documentInfo = useStudioStore((s) => s.documentInfo);
  const isLoadingDocument = useStudioStore((s) => s.isLoadingDocument);
  const loadError = useStudioStore((s) => s.loadError);
  const currentPage = useStudioStore((s) => s.currentPage);
  const scrollRequest = useStudioStore((s) => s.scrollRequest);
  const zoom = useStudioStore((s) => s.zoom);
  const zoomMode = useStudioStore((s) => s.zoomMode);
  const viewRotation = useStudioStore((s) => s.viewRotation);
  const activeTool = useStudioStore((s) => s.activeTool);

  const openFile = useStudioStore((s) => s.openFile);
  const setCurrentPage = useStudioStore((s) => s.setCurrentPage);
  const clearScrollRequest = useStudioStore((s) => s.clearScrollRequest);
  const cachePageDimensions = useStudioStore((s) => s.cachePageDimensions);
  const syncFitZoomDisplay = useStudioStore((s) => s.syncFitZoomDisplay);

  const documentId = documentInfo?.id ?? null;

  // Reset visibility map setiap kali dokumen berganti atau ditutup.
  useEffect(() => {
    visibilityMapRef.current.clear();
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
      scrollContainerRef.current.scrollLeft = 0;
    }
  }, [documentId]);

  // Eksekusi permintaan scroll dari toolbar, thumbnail, bookmark, status bar, atau keyboard.
  useEffect(() => {
    if (!scrollRequest) return;
    const target = document.getElementById(`pdf-page-${scrollRequest.pageNumber}`);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    clearScrollRequest();
  }, [scrollRequest, clearScrollRequest]);

  // Pantau ukuran viewport workspace; abaikan perubahan <= 1px agar scrollbar tidak memicu loop.
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;

    const updateSize = () => {
      const nextWidth = el.clientWidth;
      const nextHeight = el.clientHeight;
      setContainerSize((prev) => {
        if (
          Math.abs(prev.width - nextWidth) < 2 &&
          Math.abs(prev.height - nextHeight) < 2
        ) {
          return prev;
        }
        return { width: nextWidth, height: nextHeight };
      });
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, [documentId]);

  // Fit-width dan fit-page menggunakan dimensi halaman aktif (akurat untuk dokumen ukuran campuran).
  const activePageDims = getResolvedPageDimensions(documentInfo, currentPage);
  const effectiveScale = useMemo(() => {
    if (!activePageDims || zoomMode === 'custom') return zoom;

    const normalizedRot = normalizePageRotation(viewRotation);
    const swapped = normalizedRot === 90 || normalizedRot === 270;
    const pageW = swapped ? activePageDims.heightPt : activePageDims.widthPt;
    const pageH = swapped ? activePageDims.widthPt : activePageDims.heightPt;

    const usableW = Math.max(240, containerSize.width - 64);
    const usableH = Math.max(240, containerSize.height - 64);

    if (zoomMode === 'fit-width') {
      return Math.max(0.25, Math.min(3.0, Number((usableW / pageW).toFixed(2))));
    }
    const ratio = Math.min(usableW / pageW, usableH / pageH);
    return Math.max(0.25, Math.min(3.0, Number(ratio.toFixed(2))));
  }, [activePageDims, zoomMode, viewRotation, containerSize.width, containerSize.height, zoom]);

  // Sinkronkan tampilan zoom di toolbar/status bar tanpa memasukkan `zoom` ke dependency array.
  useEffect(() => {
    if (!documentId || zoomMode === 'custom') return;
    syncFitZoomDisplay(effectiveScale);
  }, [documentId, zoomMode, effectiveScale, syncFitZoomDisplay]);

  const handleVisibleChange = useCallback(
    (pageNumber: number, ratio: number) => {
      if (ratio <= 0) {
        visibilityMapRef.current.delete(pageNumber);
      } else {
        visibilityMapRef.current.set(pageNumber, ratio);
      }

      let bestPage = -1;
      let bestRatio = 0;
      for (const [page, value] of visibilityMapRef.current.entries()) {
        if (value > bestRatio) {
          bestRatio = value;
          bestPage = page;
        }
      }
      if (bestPage > 0 && bestRatio >= 0.15) {
        setCurrentPage(bestPage);
      }
    },
    [setCurrentPage]
  );

  const pageNumbers = useMemo(() => {
    if (!documentInfo) return [];
    return Array.from({ length: documentInfo.pageCount }, (_, i) => i + 1);
  }, [documentInfo]);

  const handleDragOver = (e: DragEvent<HTMLElement>) => {
    e.preventDefault();
    if (!isDraggingFile) setIsDraggingFile(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLElement>) => {
    if (e.currentTarget === e.target) {
      setIsDraggingFile(false);
    }
  };

  const handleDrop = (e: DragEvent<HTMLElement>) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void openFile(file);
    }
  };

  const isHandMode = activeTool === 'hand';

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!isHandMode || !scrollContainerRef.current) return;
    panStateRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      scrollLeft: scrollContainerRef.current.scrollLeft,
      scrollTop: scrollContainerRef.current.scrollTop,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!panStateRef.current.active || !scrollContainerRef.current) return;
    const dx = e.clientX - panStateRef.current.startX;
    const dy = e.clientY - panStateRef.current.startY;
    scrollContainerRef.current.scrollLeft = panStateRef.current.scrollLeft - dx;
    scrollContainerRef.current.scrollTop = panStateRef.current.scrollTop - dy;
  };

  const handlePointerUp = () => {
    panStateRef.current.active = false;
  };

  return (
    <main
      className="relative flex-1 min-w-0 min-h-0 bg-[#F1F2F4] overflow-hidden"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      aria-label="Workspace dokumen PDF"
    >
      {isLoadingDocument && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#F1F2F4]/85">
          <Loader2 className="w-6 h-6 text-[#1D4ED8] animate-spin" />
          <p className="mt-2.5 text-xs font-medium text-[#374151]">
            Membuka dokumen PDF secara lokal...
          </p>
        </div>
      )}

      {!pdfProxy || !documentInfo ? (
        <EmptyWorkspace
          onOpenFileClick={onOpenFileClick}
          isDragging={isDraggingFile}
          loadError={loadError}
        />
      ) : (
        <div
          ref={scrollContainerRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className={`h-full w-full overflow-auto studio-scroll px-6 py-8 ${
            isHandMode ? 'cursor-grab active:cursor-grabbing select-none' : ''
          }`}
        >
          <div className="flex flex-col items-center gap-6 min-w-max">
            {pageNumbers.map((pageNumber) => {
              const dims =
                documentInfo.pageDimensions[pageNumber] ??
                documentInfo.defaultPageDimensions;
              return (
                <PdfPageCanvas
                  key={`${documentInfo.id}-page-${pageNumber}`}
                  pdfProxy={pdfProxy}
                  pageNumber={pageNumber}
                  scale={effectiveScale}
                  rotationOffset={viewRotation}
                  baseWidthPt={dims.widthPt}
                  baseHeightPt={dims.heightPt}
                  onVisibleChange={handleVisibleChange}
                  onDimensionsResolved={cachePageDimensions}
                />
              );
            })}
          </div>
        </div>
      )}

      {isDraggingFile && documentInfo && (
        <div className="pointer-events-none absolute inset-3 z-30 flex items-center justify-center bg-white/85 border-2 border-dashed border-[#1D4ED8] rounded-lg">
          <p className="text-sm font-semibold text-[#1D4ED8]">
            Lepaskan file PDF untuk membukanya secara lokal
          </p>
        </div>
      )}
    </main>
  );
}
