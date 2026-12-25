import { useStudioStore } from '@/src/store/useStudioStore';
import { PageThumbnails } from '@/src/components/sidebar/PageThumbnails';
import { OutlineTree } from '@/src/components/sidebar/OutlineTree';
import { ToolStatusNotice } from '@/src/components/sidebar/ToolStatusNotice';
import type { SidebarTab } from '@/src/types/pdf';

const SIDEBAR_TABS: { id: SidebarTab; label: string }[] = [
  { id: 'thumbnails', label: 'Halaman' },
  { id: 'outline', label: 'Bookmark' },
  { id: 'annotations', label: 'Anotasi' },
];

export function DocumentSidebar() {
  const sidebarOpen = useStudioStore((s) => s.sidebarOpen);
  const sidebarTab = useStudioStore((s) => s.sidebarTab);
  const setSidebarTab = useStudioStore((s) => s.setSidebarTab);
  const documentInfo = useStudioStore((s) => s.documentInfo);

  if (!sidebarOpen) return null;

  return (
    <aside
      className="w-[232px] lg:w-[248px] shrink-0 bg-white border-r border-[#E5E7EB] flex flex-col min-h-0 select-none"
      aria-label="Sidebar dokumen"
    >
      <div className="p-2 border-b border-[#E5E7EB] shrink-0">
        <div
          className="grid grid-cols-3 gap-0.5 p-0.5 bg-[#F3F4F6] rounded-md"
          role="tablist"
          aria-label="Tab panel dokumen"
        >
          {SIDEBAR_TABS.map((tab) => {
            const isActive = sidebarTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setSidebarTab(tab.id)}
                className={`py-1.5 px-1 text-[11px] font-medium rounded-[5px] transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-white text-[#111827] shadow-[0_1px_2px_rgba(0,0,0,0.05)]'
                    : 'text-[#6B7280] hover:text-[#111827]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto studio-scroll min-h-0">
        {sidebarTab === 'thumbnails' && <PageThumbnails />}
        {sidebarTab === 'outline' && <OutlineTree />}
        {sidebarTab === 'annotations' && (
          <div className="p-3">
            <ToolStatusNotice
              title="Panel Anotasi"
              description="Daftar sorotan, komentar, dan coretan pada dokumen akan ditampilkan di sini setelah Annotation Engine aktif."
              engineLabel="PDF.js + Rust Writer"
            />
          </div>
        )}
      </div>

      <div className="px-3 py-2 border-t border-[#E5E7EB] bg-[#F7F8FA] text-[11px] text-[#6B7280] shrink-0 tabular-nums">
        {documentInfo ? (
          <span>
            {sidebarTab === 'thumbnails' && `${documentInfo.pageCount} halaman`}
            {sidebarTab === 'outline' &&
              `${documentInfo.outline.length} bookmark utama`}
            {sidebarTab === 'annotations' && 'Modul dalam pengembangan'}
          </span>
        ) : (
          <span>Menunggu dokumen lokal</span>
        )}
      </div>
    </aside>
  );
}
