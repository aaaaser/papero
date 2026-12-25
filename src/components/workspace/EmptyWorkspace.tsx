import { FolderOpen, ShieldCheck } from 'lucide-react';
import { MODULE_STATUS_LIST } from '@/src/config/tools';

interface EmptyWorkspaceProps {
  onOpenFileClick: () => void;
  isDragging: boolean;
  loadError: string | null;
}

export function EmptyWorkspace({
  onOpenFileClick,
  isDragging,
  loadError,
}: EmptyWorkspaceProps) {
  return (
    <div className="h-full w-full flex items-center justify-center p-6 sm:p-10 overflow-y-auto studio-scroll">
      <div className="w-full max-w-xl">
        <div
          className={`bg-white border rounded-lg p-8 sm:p-10 text-center transition-colors ${
            isDragging
              ? 'border-[#1D4ED8] bg-[#EFF6FF]/40'
              : 'border-[#E5E7EB]'
          }`}
        >
          <div className="mx-auto w-11 h-11 rounded-md bg-[#F3F4F6] flex items-center justify-center mb-5">
            <FolderOpen className="w-5 h-5 text-[#374151]" />
          </div>

          <h1 className="text-xl font-semibold tracking-tight text-[#111827] text-balance">
            Buka dokumen PDF dari perangkat Anda
          </h1>

          <p className="mt-2.5 text-sm text-[#4B5563] leading-relaxed max-w-md mx-auto">
            Tarik dan letakkan file <span className="font-mono text-[#111827]">.pdf</span> ke
            area workspace ini, atau pilih file secara langsung. Pratinjau halaman, thumbnail,
            bookmark, dan metadata dibaca lokal dengan PDF.js.
          </p>

          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={onOpenFileClick}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#111827] hover:bg-[#1F2937] rounded-md transition-colors whitespace-nowrap"
            >
              <FolderOpen className="w-4 h-4" />
              <span>Buka File PDF</span>
            </button>
          </div>

          {loadError && (
            <p className="mt-4 text-xs text-[#B91C1C]" role="alert">
              {loadError}
            </p>
          )}

          <div className="mt-7 pt-5 border-t border-[#F3F4F6] flex items-center justify-center gap-2 text-xs text-[#6B7280]">
            <ShieldCheck className="w-3.5 h-3.5 text-[#4B5563] shrink-0" />
            <span>
              Diproses 100% lokal · Tanpa akun · Tanpa unggah ke server
            </span>
          </div>
        </div>

        {/* Ringkasan status arsitektur yang jujur */}
        <div className="mt-6 px-1">
          <h2 className="text-xs font-semibold text-[#374151] mb-2.5">
            Status Fondasi Modul
          </h2>
          <div className="divide-y divide-[#E5E7EB] border-t border-b border-[#E5E7EB]">
            {MODULE_STATUS_LIST.map((mod) => (
              <div
                key={mod.id}
                className="flex items-center justify-between gap-4 py-2 text-xs"
              >
                <div className="min-w-0">
                  <span className="font-medium text-[#111827]">{mod.name}</span>
                  <span className="text-[#9CA3AF] mx-1.5" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-[#6B7280]">{mod.engine}</span>
                </div>
                <span
                  className={`whitespace-nowrap shrink-0 text-[11px] font-medium ${
                    mod.availability === 'available'
                      ? 'text-[#1D4ED8]'
                      : 'text-[#6B7280]'
                  }`}
                >
                  {mod.availability === 'available' ? 'Tersedia' : 'Belum tersedia'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
