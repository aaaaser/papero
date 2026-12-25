import { useEffect, useRef, useState } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import type { PdfPageDimensions } from '@/src/types/pdf';
import {
  isRenderCancelledError,
  normalizePageRotation,
  releaseCanvasMemory,
  releasePageResources,
  startPageRender,
} from '@/src/core/pdf-renderer/renderService';

interface PdfPageCanvasProps {
  pdfProxy: PDFDocumentProxy;
  pageNumber: number;
  scale: number;
  rotationOffset: number;
  baseWidthPt: number;
  baseHeightPt: number;
  onVisibleChange?: (pageNumber: number, ratio: number) => void;
  onDimensionsResolved?: (pageNumber: number, dimensions: PdfPageDimensions) => void;
}

export function PdfPageCanvas({
  pdfProxy,
  pageNumber,
  scale,
  rotationOffset,
  baseWidthPt,
  baseHeightPt,
  onVisibleChange,
  onDimensionsResolved,
}: PdfPageCanvasProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isNearViewport, setIsNearViewport] = useState(pageNumber <= 2);
  const [isRendered, setIsRendered] = useState(false);
  const [renderError, setRenderError] = useState<string | null>(null);

  const normalizedRot = normalizePageRotation(rotationOffset);
  const swapped = normalizedRot === 90 || normalizedRot === 270;
  const displayWidth = Math.max(1, Math.floor((swapped ? baseHeightPt : baseWidthPt) * scale));
  const displayHeight = Math.max(1, Math.floor((swapped ? baseWidthPt : baseHeightPt) * scale));

  // Observer 1: kelola alokasi & pelepasan canvas dua arah agar RAM stabil pada dokumen besar.
  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;

    const renderObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setIsNearViewport(entry.isIntersecting);
      },
      {
        rootMargin: '700px 0px',
        threshold: 0,
      }
    );

    renderObserver.observe(el);
    return () => renderObserver.disconnect();
  }, []);

  // Observer 2: pantau rasio visibilitas tepat di viewport (rootMargin 0px) untuk halaman aktif.
  useEffect(() => {
    const el = wrapperRef.current;
    if (!el || !onVisibleChange) return;

    const visibilityObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        onVisibleChange(pageNumber, entry.isIntersecting ? entry.intersectionRatio : 0);
      },
      {
        rootMargin: '0px',
        threshold: [0, 0.15, 0.35, 0.6, 0.85, 1],
      }
    );

    visibilityObserver.observe(el);
    return () => {
      visibilityObserver.disconnect();
      onVisibleChange(pageNumber, 0);
    };
  }, [pageNumber, onVisibleChange]);

  // Render saat dekat viewport, dan lepas bitmap canvas + resource halaman saat menjauh.
  useEffect(() => {
    if (!isNearViewport) {
      releaseCanvasMemory(canvasRef.current);
      setIsRendered(false);
      setRenderError(null);
      releasePageResources(pdfProxy, pageNumber);
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    let disposed = false;
    setIsRendered(false);
    setRenderError(null);

    const handle = startPageRender({
      pdfDocument: pdfProxy,
      pageNumber,
      canvas,
      scale,
      rotationOffset,
      maxPixelRatio: 2,
      onPageMetrics: (dims) => {
        if (!disposed) {
          onDimensionsResolved?.(pageNumber, dims);
        }
      },
    });

    handle.task
      .then(() => {
        if (!disposed) {
          setIsRendered(true);
        }
      })
      .catch((error: unknown) => {
        if (disposed || isRenderCancelledError(error)) {
          return;
        }
        const message =
          error instanceof Error ? error.message : 'Gagal merender halaman PDF.';
        setRenderError(message);
      });

    return () => {
      disposed = true;
      handle.cancel();
    };
  }, [isNearViewport, pdfProxy, pageNumber, scale, rotationOffset, onDimensionsResolved]);

  // Pastikan memori canvas & halaman dilepas saat komponen di-unmount.
  useEffect(() => {
    const canvas = canvasRef.current;
    return () => {
      releaseCanvasMemory(canvas);
      releasePageResources(pdfProxy, pageNumber);
    };
  }, [pdfProxy, pageNumber]);

  return (
    <div
      id={`pdf-page-${pageNumber}`}
      ref={wrapperRef}
      style={{ width: displayWidth, height: displayHeight }}
      className="relative bg-white border border-[#E5E7EB] shadow-[0_2px_10px_rgba(17,24,39,0.06)] mx-auto shrink-0"
      data-page-number={pageNumber}
    >
      <canvas
        ref={canvasRef}
        className={`block w-full h-full transition-opacity duration-150 ${
          isRendered && !renderError ? 'opacity-100' : 'opacity-0'
        }`}
      />
      {!isRendered && !renderError && (
        <div className="absolute inset-0 flex items-center justify-center bg-white">
          <span className="text-xs font-mono text-[#9CA3AF] tabular-nums">
            Halaman {pageNumber}
          </span>
        </div>
      )}
      {renderError && (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center bg-white p-6 text-center"
          role="alert"
        >
          <p className="text-xs font-semibold text-[#991B1B]">
            Halaman {pageNumber} gagal dirender
          </p>
          <p className="mt-1 text-[11px] text-[#6B7280] max-w-xs break-words">
            {renderError}
          </p>
        </div>
      )}
    </div>
  );
}
