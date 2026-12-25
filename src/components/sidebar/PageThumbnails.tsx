import { useEffect, useRef, useState } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import {
  isRenderCancelledError,
  releaseCanvasMemory,
  releasePageResources,
  startPageRender,
} from '@/src/core/pdf-renderer/renderService';
import { useStudioStore } from '@/src/store/useStudioStore';

interface ThumbnailItemProps {
  pdfProxy: PDFDocumentProxy;
  pageNumber: number;
  isActive: boolean;
  rotationOffset: number;
  onSelect: (pageNumber: number) => void;
}

function ThumbnailItem({
  pdfProxy,
  pageNumber,
  isActive,
  rotationOffset,
  onSelect,
}: ThumbnailItemProps) {
  const containerRef = useRef<HTMLButtonElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isVisible, setIsVisible] = useState(pageNumber <= 6);
  const [rendered, setRendered] = useState(false);
  const [renderFailed, setRenderFailed] = useState(false);

  // Observer dua arah agar bitmap thumbnail dilepas ketika jauh keluar dari viewport sidebar.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setIsVisible(entry.isIntersecting);
      },
      { rootMargin: '250px 0px', threshold: 0 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isVisible) {
      releaseCanvasMemory(canvasRef.current);
      setRendered(false);
      setRenderFailed(false);
      releasePageResources(pdfProxy, pageNumber);
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    let disposed = false;
    setRendered(false);
    setRenderFailed(false);

    const renderHandle = startPageRender({
      pdfDocument: pdfProxy,
      pageNumber,
      canvas,
      scale: 0.24,
      rotationOffset,
      maxPixelRatio: 1.5,
    });

    renderHandle.task
      .then(() => {
        if (!disposed) setRendered(true);
      })
      .catch((error: unknown) => {
        if (disposed || isRenderCancelledError(error)) {
          return;
        }
        setRenderFailed(true);
      });

    return () => {
      disposed = true;
      renderHandle.cancel();
    };
  }, [isVisible, pdfProxy, pageNumber, rotationOffset]);

  useEffect(() => {
    const canvas = canvasRef.current;
    return () => {
      releaseCanvasMemory(canvas);
      releasePageResources(pdfProxy, pageNumber);
    };
  }, [pdfProxy, pageNumber]);

  return (
    <button
      ref={containerRef}
      type="button"
      onClick={() => onSelect(pageNumber)}
      aria-current={isActive ? 'page' : undefined}
      className={`group w-full flex flex-col items-center gap-1.5 p-2 rounded-md transition-colors ${
        isActive ? 'bg-[#EFF6FF]' : 'hover:bg-[#F3F4F6]'
      }`}
    >
      <div
        className={`relative bg-white overflow-hidden rounded-[2px] border transition-colors min-h-[112px] min-w-[82px] flex items-center justify-center ${
          isActive
            ? 'border-[#1D4ED8] shadow-[0_1px_4px_rgba(29,78,216,0.18)]'
            : 'border-[#E5E7EB] group-hover:border-[#D1D5DB] shadow-[0_1px_2px_rgba(0,0,0,0.04)]'
        }`}
      >
        <canvas
          ref={canvasRef}
          className={`block max-w-[138px] max-h-[190px] w-auto h-auto transition-opacity duration-150 ${
            rendered && !renderFailed ? 'opacity-100' : 'opacity-0'
          }`}
        />
        {!rendered && !renderFailed && (
          <span className="absolute inset-0 flex items-center justify-center text-[11px] font-mono text-[#9CA3AF]">
            {pageNumber}
          </span>
        )}
        {renderFailed && (
          <span className="absolute inset-0 flex items-center justify-center text-[10px] font-medium text-[#B91C1C]">
            Gagal
          </span>
        )}
      </div>
      <span
        className={`text-[11px] font-mono tabular-nums ${
          isActive ? 'text-[#1D4ED8] font-medium' : 'text-[#6B7280]'
        }`}
      >
        {pageNumber}
      </span>
    </button>
  );
}

export function PageThumbnails() {
  const pdfProxy = useStudioStore((s) => s.pdfProxy);
  const documentInfo = useStudioStore((s) => s.documentInfo);
  const currentPage = useStudioStore((s) => s.currentPage);
  const viewRotation = useStudioStore((s) => s.viewRotation);
  const requestScrollToPage = useStudioStore((s) => s.requestScrollToPage);

  if (!pdfProxy || !documentInfo) {
    return (
      <div className="p-4 text-xs text-[#6B7280] leading-relaxed">
        Thumbnail halaman akan muncul otomatis setelah Anda membuka dokumen PDF lokal.
      </div>
    );
  }

  const pages = Array.from({ length: documentInfo.pageCount }, (_, i) => i + 1);

  return (
    <div className="p-2 space-y-1">
      {pages.map((pageNumber) => (
        <ThumbnailItem
          key={`${documentInfo.id}-${pageNumber}`}
          pdfProxy={pdfProxy}
          pageNumber={pageNumber}
          isActive={pageNumber === currentPage}
          rotationOffset={viewRotation}
          onSelect={requestScrollToPage}
        />
      ))}
    </div>
  );
}
