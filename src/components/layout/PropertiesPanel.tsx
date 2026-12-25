import { getToolById } from '@/src/config/tools';
import { useStudioStore } from '@/src/store/useStudioStore';
import { ToolStatusNotice } from '@/src/components/sidebar/ToolStatusNotice';
import { getResolvedPageDimensions } from '@/src/core/pdf-parser/metadataParser';
import {
  formatFileSize,
  formatPdfDate,
  getPaperSizeLabel,
} from '@/src/utils/format';

interface PropertyRowProps {
  label: string;
  value: string | null | undefined;
  mono?: boolean;
}

function PropertyRow({ label, value, mono = false }: PropertyRowProps) {
  return (
    <div className="grid grid-cols-[96px_1fr] gap-2 py-1.5 text-xs items-start">
      <span className="text-[#6B7280]">{label}</span>
      <span
        className={`text-[#111827] break-words ${
          mono ? 'font-mono tabular-nums text-[11px]' : ''
        }`}
      >
        {value || '—'}
      </span>
    </div>
  );
}

export function PropertiesPanel() {
  const propertiesOpen = useStudioStore((s) => s.propertiesOpen);
  const documentInfo = useStudioStore((s) => s.documentInfo);
  const currentPage = useStudioStore((s) => s.currentPage);
  const zoom = useStudioStore((s) => s.zoom);
  const zoomMode = useStudioStore((s) => s.zoomMode);
  const viewRotation = useStudioStore((s) => s.viewRotation);
  const activeTool = useStudioStore((s) => s.activeTool);
  const resetView = useStudioStore((s) => s.resetView);
  const setZoom = useStudioStore((s) => s.setZoom);
  const setZoomMode = useStudioStore((s) => s.setZoomMode);

  if (!propertiesOpen) return null;

  const selectedTool = getToolById(activeTool);
  const pageDims = getResolvedPageDimensions(documentInfo, currentPage);
  const paperLabel = pageDims
    ? getPaperSizeLabel(pageDims.widthMm, pageDims.heightMm)
    : null;

  return (
    <aside
      className="w-[264px] lg:w-[280px] shrink-0 bg-white border-l border-[#E5E7EB] flex flex-col min-h-0"
      aria-label="Panel properti"
    >
      <div className="px-4 py-3 border-b border-[#E5E7EB] shrink-0">
        <h2 className="text-xs font-semibold text-[#111827]">Properti</h2>
      </div>

      <div className="flex-1 overflow-y-auto studio-scroll min-h-0 divide-y divide-[#E5E7EB]">
        {/* Bagian Alat Aktif */}
        <section className="p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[11px] font-semibold text-[#4B5563]">
              Alat Aktif
            </h3>
            <span className="text-[11px] text-[#6B7280]">
              {selectedTool.availability === 'available'
                ? 'Tersedia'
                : 'Belum tersedia'}
            </span>
          </div>

          {selectedTool.availability === 'available' ? (
            <div className="text-xs space-y-1">
              <p className="font-medium text-[#111827]">{selectedTool.label}</p>
              <p className="text-[#4B5563] leading-relaxed">
                {selectedTool.description}
              </p>
            </div>
          ) : (
            <ToolStatusNotice
              title={selectedTool.label}
              description={selectedTool.description}
              engineLabel={
                selectedTool.targetEngine === 'ocr-module'
                  ? 'OCR Lokal'
                  : 'Rust PDF Engine'
              }
            />
          )}
        </section>

        {/* Bagian Tampilan */}
        <section className="p-4 space-y-2">
          <h3 className="text-[11px] font-semibold text-[#4B5563]">Tampilan</h3>

          <div className="flex items-center justify-between gap-2 text-xs py-1">
            <label htmlFor="zoom-preset-select" className="text-[#6B7280]">
              Skala
            </label>
            <select
              id="zoom-preset-select"
              disabled={!documentInfo}
              value={zoomMode === 'custom' ? String(Math.round(zoom * 100)) : zoomMode}
              onChange={(e) => {
                const value = e.target.value;
                if (value === 'fit-width' || value === 'fit-page') {
                  setZoomMode(value);
                } else {
                  setZoom(Number(value) / 100);
                }
              }}
              className="text-xs font-mono tabular-nums text-[#111827] bg-[#F7F8FA] border border-[#E5E7EB] rounded-md px-2 py-1 disabled:opacity-50"
            >
              <option value="fit-width">Pas Lebar</option>
              <option value="fit-page">Satu Halaman</option>
              <option value="50">50%</option>
              <option value="75">75%</option>
              <option value="100">100%</option>
              <option value="125">125%</option>
              <option value="150">150%</option>
              <option value="200">200%</option>
              {zoomMode === 'custom' &&
                ![50, 75, 100, 125, 150, 200].includes(Math.round(zoom * 100)) && (
                  <option value={String(Math.round(zoom * 100))}>
                    {Math.round(zoom * 100)}%
                  </option>
                )}
            </select>
          </div>

          <PropertyRow
            label="Rotasi"
            value={documentInfo ? `${viewRotation}° (pratinjau)` : '—'}
            mono={Boolean(documentInfo)}
          />

          {documentInfo && (
            <button
              type="button"
              onClick={resetView}
              className="w-full mt-1 py-1.5 px-3 text-xs font-medium text-[#374151] bg-[#F7F8FA] hover:bg-[#F3F4F6] border border-[#E5E7EB] rounded-md transition-colors"
            >
              Reset Tampilan
            </button>
          )}
        </section>

        {/* Bagian Halaman Aktif */}
        {documentInfo && pageDims && (
          <section className="p-4">
            <h3 className="text-[11px] font-semibold text-[#4B5563] mb-1.5">
              Halaman {currentPage}
            </h3>
            <div className="divide-y divide-[#F3F4F6]">
              <PropertyRow label="Ukuran" value={paperLabel} />
              <PropertyRow
                label="Dimensi (mm)"
                value={`${pageDims.widthMm} × ${pageDims.heightMm}`}
                mono
              />
              <PropertyRow
                label="Dimensi (pt)"
                value={`${pageDims.widthPt} × ${pageDims.heightPt}`}
                mono
              />
              <PropertyRow
                label="Orientasi asli"
                value={`${pageDims.nativeRotation}°`}
                mono
              />
            </div>
          </section>
        )}

        {/* Bagian Info Dokumen */}
        <section className="p-4">
          <h3 className="text-[11px] font-semibold text-[#4B5563] mb-1.5">
            Informasi Dokumen
          </h3>
          {documentInfo ? (
            <div className="divide-y divide-[#F3F4F6]">
              <PropertyRow label="File" value={documentInfo.fileName} />
              <PropertyRow
                label="Ukuran file"
                value={formatFileSize(documentInfo.fileSizeBytes)}
                mono
              />
              <PropertyRow
                label="Versi PDF"
                value={documentInfo.metadata.pdfVersion}
                mono
              />
              <PropertyRow
                label="Terenkripsi"
                value={documentInfo.metadata.isEncrypted ? 'Ya' : 'Tidak'}
              />
              <PropertyRow
                label="Halaman"
                value={String(documentInfo.pageCount)}
                mono
              />
              <PropertyRow label="Judul" value={documentInfo.metadata.title} />
              <PropertyRow label="Penulis" value={documentInfo.metadata.author} />
              <PropertyRow label="Pembuat" value={documentInfo.metadata.creator} />
              <PropertyRow label="Produser" value={documentInfo.metadata.producer} />
              <PropertyRow
                label="Dibuat"
                value={formatPdfDate(documentInfo.metadata.creationDate)}
                mono
              />
              <PropertyRow
                label="Diubah"
                value={formatPdfDate(documentInfo.metadata.modificationDate)}
                mono
              />
            </div>
          ) : (
            <p className="text-xs text-[#6B7280] leading-relaxed">
              Metadata asli, dimensi halaman, dan informasi file akan tampil setelah
              Anda membuka dokumen PDF lokal.
            </p>
          )}
        </section>
      </div>
    </aside>
  );
}
