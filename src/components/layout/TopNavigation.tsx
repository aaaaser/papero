import {
  FolderOpen,
  Keyboard,
  PanelLeft,
  PanelRight,
  X,
} from 'lucide-react';
import { BrandMark } from '@/src/components/common/BrandMark';
import { useStudioStore } from '@/src/store/useStudioStore';

interface TopNavigationProps {
  onOpenFileClick: () => void;
}

export function TopNavigation({ onOpenFileClick }: TopNavigationProps) {
  const documentInfo = useStudioStore((s) => s.documentInfo);
  const closeDocument = useStudioStore((s) => s.closeDocument);
  const sidebarOpen = useStudioStore((s) => s.sidebarOpen);
  const toggleSidebar = useStudioStore((s) => s.toggleSidebar);
  const propertiesOpen = useStudioStore((s) => s.propertiesOpen);
  const toggleProperties = useStudioStore((s) => s.toggleProperties);
  const setShortcutsModalOpen = useStudioStore((s) => s.setShortcutsModalOpen);

  return (
    <header className="h-12 shrink-0 bg-white border-b border-[#E5E7EB] px-3 flex items-center justify-between gap-4 select-none">
      {/* Zona Kiri: Identitas aplikasi dan aksi dokumen */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex items-center gap-2 shrink-0">
          <BrandMark className="w-5 h-5" />
          <span className="text-[14px] font-semibold tracking-tight text-[#111827] whitespace-nowrap shrink-0">
            PDF Studio
          </span>
        </div>

        <span className="h-4 w-px bg-[#E5E7EB] shrink-0" aria-hidden="true" />

        <nav className="flex items-center gap-1 shrink-0" aria-label="Navigasi dokumen">
          <button
            type="button"
            onClick={onOpenFileClick}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#111827] rounded-md hover:bg-[#F3F4F6] transition-colors whitespace-nowrap shrink-0"
            title="Buka file PDF lokal (Ctrl+O)"
          >
            <FolderOpen className="w-3.5 h-3.5 text-[#4B5563]" />
            <span>Buka</span>
          </button>

          {documentInfo && (
            <button
              type="button"
              onClick={closeDocument}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#4B5563] hover:text-[#111827] rounded-md hover:bg-[#F3F4F6] transition-colors whitespace-nowrap shrink-0"
              title="Tutup dokumen aktif"
            >
              <X className="w-3.5 h-3.5" />
              <span>Tutup</span>
            </button>
          )}
        </nav>
      </div>

      {/* Zona Tengah: Nama file aktif */}
      <div className="hidden md:flex items-center justify-center min-w-0 flex-1 px-4">
        {documentInfo ? (
          <div className="flex items-center gap-2 min-w-0 text-xs">
            <span
              className="font-medium text-[#111827] truncate max-w-[360px]"
              title={documentInfo.fileName}
            >
              {documentInfo.fileName}
            </span>
            <span className="text-[#9CA3AF]" aria-hidden="true">
              ·
            </span>
            <span className="text-[#6B7280] whitespace-nowrap shrink-0 tabular-nums">
              {documentInfo.pageCount} halaman
            </span>
          </div>
        ) : (
          <span className="text-xs text-[#6B7280] whitespace-nowrap truncate">
            Tidak ada dokumen terbuka
          </span>
        )}
      </div>

      {/* Zona Kanan: Kontrol panel & pintasan */}
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={() => setShortcutsModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-2 py-1.5 text-xs font-medium text-[#4B5563] hover:text-[#111827] rounded-md hover:bg-[#F3F4F6] transition-colors whitespace-nowrap shrink-0"
          title="Pintasan keyboard"
        >
          <Keyboard className="w-3.5 h-3.5" />
          <span className="hidden lg:inline">Pintasan</span>
        </button>

        <span className="h-4 w-px bg-[#E5E7EB] mx-1 shrink-0" aria-hidden="true" />

        <button
          type="button"
          onClick={toggleSidebar}
          aria-pressed={sidebarOpen}
          title="Tampilkan/sembunyikan sidebar dokumen (Ctrl+B)"
          className={`inline-flex items-center gap-1.5 px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
            sidebarOpen
              ? 'bg-[#F3F4F6] text-[#111827]'
              : 'text-[#6B7280] hover:text-[#111827] hover:bg-[#F3F4F6]'
          }`}
        >
          <PanelLeft className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Sidebar</span>
        </button>

        <button
          type="button"
          onClick={toggleProperties}
          aria-pressed={propertiesOpen}
          title="Tampilkan/sembunyikan panel properti (Ctrl+I)"
          className={`inline-flex items-center gap-1.5 px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
            propertiesOpen
              ? 'bg-[#F3F4F6] text-[#111827]'
              : 'text-[#6B7280] hover:text-[#111827] hover:bg-[#F3F4F6]'
          }`}
        >
          <PanelRight className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Properti</span>
        </button>
      </div>
    </header>
  );
}
