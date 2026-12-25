import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type DragEvent,
  type PointerEvent,
} from 'react';
import { Loader2 } from 'lucide-react';
import { useStudioStore } from '@/src/store/useStudioStore';
import { EmptyWorkspace } from '@/src/components/workspace/EmptyWorkspace';
import { PdfPageCanvas } from '@/src/components/workspace/PdfPageCanvas';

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
  const zoom = useStudioStore((s) => s.zoom);
  const zoomMode = useStudioStore((s) => s.zoomMode);
  const viewRotation = useStudioStore((s) => s.viewRotation);
  const activeTool = useStudioStore((s) => s.activeTool);
  const openFile = useStudioStore((s) => s.openFile);
  const setCurrentPage = useStudioStore((s) => s.setCurrentPage);

  // Pantau ukuran viewport workspace untuk kalkulasi fit-width / fit-page yang akurat.
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;

    const updateSize = () => {
      setContainerSize({ width: el.clientWidth, height: el.clientHeight });
    };
    updateSize();

    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, [documentInfo]);

  const effectiveScale = (() => {
    if (!documentInfo || documentInfo.pageDimensions.length === 0) return zoom;
    const firstPage = documentInfo.pageDimensions[0];
    const normalizedRot = ((viewRotation % 360) + 360) % 360;
    const swapped = normalizedRot === 90 || normalizedRot === 270;
    const pageW = swapped ? firstPage.heightPt : firstPage.widthPt;
    const pageH = swapped ? firstPage.widthPt : firstPage.heightPt;

    const usableW = Math.max(240, containerSize.width - 64);
    const usableH = Math.max(240, containerSize.height - 64);

    if (zoomMode === 'fit-width') {
      return Math.max(0.25, Math.min(3.0, Number((usableW / pageW).toFixed(3))));
    }
    if (zoomMode === 'fit-page') {
      const ratio = Math.min(usableW / pageW, usableH / pageH);
      return Math.max(0.25, Math.min(3.0, Number(ratio.toFixed(3))));
    }
    return zoom;
  })();

  // Sinkronkan tampilan angka zoom di toolbar/status bar ketika mode fit aktif.
  useEffect(() => {
    if (documentInfo && zoomMode !== 'custom') {
      const rounded = Number(effectiveScale.toFixed(2));
      if (Math.abs(rounded - zoom) >= 0.01) {
        useStudioStore.setState({ zoom: rounded });
      }
    }
  }, [documentInfo, zoomMode, effectiveScale, zoom]);

  const handleVisibleChange = useCallback(
    (pageNumber: number, ratio: number) => {
      visibilityMapRef.current.set(pageNumber, ratio);
      let bestPage = pageNumber;
      let bestRatio = -1;
      for (const [page, value] of visibilityMapRef.current.entries()) {
        if (value > bestRatio) {
          bestRatio = value;
          bestPage = page;
        }
      }
      if (bestRatio > 0.15) {
        setCurrentPage(bestPage);
      }
    },
    [setCurrentPage]
  );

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
            {documentInfo.pageDimensions.map((dims, idx) => (
              <PdfPageCanvas
                key={`${documentInfo.id}-page-${idx + 1}`}
                pdfProxy={pdfProxy}
                pageNumber={idx + 1}
                scale={effectiveScale}
                rotationOffset={viewRotation}
                baseWidthPt={dims.widthPt}
                baseHeightPt={dims.heightPt}
                onVisibleChange={handleVisibleChange}
              />
            ))}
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
