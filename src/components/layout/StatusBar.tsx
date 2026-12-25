import { useEffect, useState } from 'react';
import { useStudioStore } from '@/src/store/useStudioStore';
import { formatFileSize } from '@/src/utils/format';

export function StatusBar() {
  const documentInfo = useStudioStore((s) => s.documentInfo);
  const currentPage = useStudioStore((s) => s.currentPage);
  const zoom = useStudioStore((s) => s.zoom);
  const runtimeMode = useStudioStore((s) => s.runtimeMode);
  const setCurrentPage = useStudioStore((s) => s.setCurrentPage);

  const [pageInput, setPageInput] = useState(String(currentPage));

  useEffect(() => {
    setPageInput(String(currentPage));
  }, [currentPage]);

  const pageDims = documentInfo?.pageDimensions[currentPage - 1];

  const commitPageInput = () => {
    const parsed = Number.parseInt(pageInput, 10);
    if (!Number.isNaN(parsed) && documentInfo) {
      setCurrentPage(parsed);
      const target = document.getElementById(
        `pdf-page-${Math.max(1, Math.min(documentInfo.pageCount, parsed))}`
      );
      target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      setPageInput(String(currentPage));
    }
  };

  return (
    <footer className="h-7 shrink-0 bg-white border-t border-[#E5E7EB] px-3 flex items-center justify-between gap-4 text-[11px] text-[#4B5563] select-none">
      {/* Kiri: Navigasi halaman langsung & info fisik dokumen */}
      <div className="flex items-center gap-2.5 min-w-0">
        {documentInfo ? (
          <>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                commitPageInput();
              }}
              className="flex items-center gap-1.5 shrink-0"
            >
              <span>Halaman</span>
              <input
                type="text"
                inputMode="numeric"
                aria-label="Nomor halaman saat ini"
                value={pageInput}
                onChange={(e) => setPageInput(e.target.value)}
                onBlur={commitPageInput}
                className="w-10 h-5 px-1 text-center font-mono tabular-nums text-[11px] text-[#111827] bg-[#F7F8FA] border border-[#E5E7EB] rounded-[4px]"
              />
              <span className="font-mono tabular-nums text-[#6B7280]">
                / {documentInfo.pageCount}
              </span>
            </form>

            {pageDims && (
              <>
                <span className="text-[#D1D5DB] hidden sm:inline" aria-hidden="true">
                  |
                </span>
                <span className="hidden sm:inline font-mono tabular-nums text-[#6B7280] whitespace-nowrap">
                  {pageDims.widthMm} × {pageDims.heightMm} mm
                </span>
              </>
            )}

            <span className="text-[#D1D5DB] hidden md:inline" aria-hidden="true">
              |
            </span>
            <span className="hidden md:inline font-mono tabular-nums text-[#6B7280] whitespace-nowrap">
              {formatFileSize(documentInfo.fileSizeBytes)}
            </span>
          </>
        ) : (
          <span className="text-[#6B7280] whitespace-nowrap">Siap membuka dokumen lokal</span>
        )}
      </div>

      {/* Kanan: Zoom & mode runtime */}
      <div className="flex items-center gap-2.5 shrink-0">
        <span className="font-mono tabular-nums text-[#374151]">
          {Math.round(zoom * 100)}%
        </span>
        <span className="text-[#D1D5DB]" aria-hidden="true">
          |
        </span>
        <span className="text-[#6B7280] whitespace-nowrap">
          {runtimeMode === 'tauri' ? 'Lokal · Desktop Tauri' : 'Lokal · Web Preview'}
        </span>
      </div>
    </footer>
  );
}
