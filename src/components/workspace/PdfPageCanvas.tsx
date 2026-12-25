import { useEffect, useRef, useState } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { startPageRender } from '@/src/core/pdf-renderer/renderService';

interface PdfPageCanvasProps {
  pdfProxy: PDFDocumentProxy;
  pageNumber: number;
  scale: number;
  rotationOffset: number;
  baseWidthPt: number;
  baseHeightPt: number;
  onVisibleChange?: (pageNumber: number, ratio: number) => void;
}

export function PdfPageCanvas({
  pdfProxy,
  pageNumber,
  scale,
  rotationOffset,
  baseWidthPt,
  baseHeightPt,
  onVisibleChange,
}: PdfPageCanvasProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [nearViewport, setNearViewport] = useState(pageNumber <= 3);
  const [isRendered, setIsRendered] = useState(false);

  const normalizedRot = ((rotationOffset % 360) + 360) % 360;
  const swapped = normalizedRot === 90 || normalizedRot === 270;
  const displayWidth = Math.max(1, Math.floor((swapped ? baseHeightPt : baseWidthPt) * scale));
  const displayHeight = Math.max(1, Math.floor((swapped ? baseWidthPt : baseHeightPt) * scale));

  // Lazy mount rendering agar penggunaan RAM & CPU tetap efisien pada dokumen besar.
  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setNearViewport(true);
          }
          onVisibleChange?.(pageNumber, entry.intersectionRatio);
        }
      },
      {
        rootMargin: '400px 0px',
        threshold: [0, 0.25, 0.5, 0.75, 1],
      }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [pageNumber, onVisibleChange]);

  useEffect(() => {
    if (!nearViewport || !canvasRef.current) return;

    let cancelled = false;
    setIsRendered(false);

    const handle = startPageRender({
      pdfDocument: pdfProxy,
      pageNumber,
      canvas: canvasRef.current,
      scale,
      rotationOffset,
      maxPixelRatio: 2,
    });

    handle.task
      .then(() => {
        if (!cancelled) setIsRendered(true);
      })
      .catch(() => {
        // Pembatalan render normal ketika zoom atau rotasi diubah cepat.
      });

    return () => {
      cancelled = true;
      handle.cancel();
    };
  }, [nearViewport, pdfProxy, pageNumber, scale, rotationOffset]);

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
          isRendered ? 'opacity-100' : 'opacity-0'
        }`}
      />
      {!isRendered && (
        <div className="absolute inset-0 flex items-center justify-center bg-white">
          <span className="text-xs font-mono text-[#9CA3AF] tabular-nums">
            Halaman {pageNumber}
          </span>
        </div>
      )}
    </div>
  );
}
