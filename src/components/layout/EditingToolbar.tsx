import {
  ChevronLeft,
  ChevronRight,
  FileText,
  Hand,
  Highlighter,
  ImagePlus,
  LayoutGrid,
  Maximize2,
  MessageSquare,
  Minus,
  MousePointer2,
  MoveHorizontal,
  PenLine,
  PenTool,
  Plus,
  RotateCcw,
  RotateCw,
  ScanText,
  ShieldAlert,
  Type,
  type LucideIcon,
} from 'lucide-react';
import { STUDIO_TOOLS } from '@/src/config/tools';
import { useStudioStore } from '@/src/store/useStudioStore';
import type { ToolDefinition, ToolId } from '@/src/types/pdf';

const TOOL_ICONS: Record<ToolId, LucideIcon> = {
  select: MousePointer2,
  hand: Hand,
  'edit-text': FileText,
  'add-text': Type,
  'edit-image': ImagePlus,
  highlight: Highlighter,
  comment: MessageSquare,
  draw: PenLine,
  signature: PenTool,
  redact: ShieldAlert,
  ocr: ScanText,
  'organize-pages': LayoutGrid,
};

export function EditingToolbar() {
  const documentInfo = useStudioStore((s) => s.documentInfo);
  const currentPage = useStudioStore((s) => s.currentPage);
  const zoom = useStudioStore((s) => s.zoom);
  const zoomMode = useStudioStore((s) => s.zoomMode);
  const activeTool = useStudioStore((s) => s.activeTool);

  const previousPage = useStudioStore((s) => s.previousPage);
  const nextPage = useStudioStore((s) => s.nextPage);
  const zoomIn = useStudioStore((s) => s.zoomIn);
  const zoomOut = useStudioStore((s) => s.zoomOut);
  const setZoomMode = useStudioStore((s) => s.setZoomMode);
  const rotateView = useStudioStore((s) => s.rotateView);
  const setActiveTool = useStudioStore((s) => s.setActiveTool);
  const setPropertiesOpen = useStudioStore((s) => s.setPropertiesOpen);
  const showNotice = useStudioStore((s) => s.showNotice);

  const hasDocument = Boolean(documentInfo);

  const handleSelectTool = (tool: ToolDefinition) => {
    setActiveTool(tool.id);
    if (tool.availability === 'planned') {
      setPropertiesOpen(true);
      showNotice(
        'info',
        `Alat "${tool.label}" belum tersedia.`,
        tool.description
      );
    }
  };

  const navTools = STUDIO_TOOLS.filter((t) => t.group === 'navigation');
  const editTools = STUDIO_TOOLS.filter((t) => t.group !== 'navigation');

  return (
    <div
      className="h-11 shrink-0 bg-[#F7F8FA] border-b border-[#E5E7EB] px-3 flex items-center justify-between gap-3 overflow-x-auto studio-scroll select-none"
      role="toolbar"
      aria-label="Toolbar pengeditan dan navigasi PDF"
    >
      {/* Grup Alat Navigasi & Editing */}
      <div className="flex items-center gap-1 shrink-0">
        {navTools.map((tool) => {
          const Icon = TOOL_ICONS[tool.id];
          const isActive = activeTool === tool.id;
          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => handleSelectTool(tool)}
              aria-pressed={isActive}
              title={
                tool.shortcut ? `${tool.label} (${tool.shortcut})` : tool.label
              }
              className={`inline-flex items-center gap-1.5 px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-white text-[#1D4ED8] border border-[#D1D5DB] shadow-[0_1px_2px_rgba(0,0,0,0.04)]'
                  : 'text-[#374151] hover:text-[#111827] hover:bg-white/70 border border-transparent'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">{tool.shortLabel}</span>
            </button>
          );
        })}

        <span className="h-5 w-px bg-[#E5E7EB] mx-1.5 shrink-0" aria-hidden="true" />

        {/* Alat editing lanjutan — status jujur: belum tersedia */}
        <div className="flex items-center gap-0.5 shrink-0" aria-label="Alat editing dalam pengembangan">
          {editTools.map((tool) => {
            const Icon = TOOL_ICONS[tool.id];
            const isActive = activeTool === tool.id;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => handleSelectTool(tool)}
                aria-pressed={isActive}
                title={`${tool.label} — Belum tersedia (${tool.description})`}
                className={`inline-flex items-center gap-1.5 px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-white text-[#111827] border border-[#D1D5DB]'
                    : 'text-[#6B7280] hover:text-[#111827] hover:bg-white/70 border border-transparent'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="hidden 2xl:inline">{tool.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Grup Navigasi Halaman, Zoom, dan Rotasi Tampilan */}
      <div className="flex items-center gap-1 shrink-0">
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={previousPage}
            disabled={!hasDocument || currentPage <= 1}
            title="Halaman sebelumnya (←)"
            aria-label="Halaman sebelumnya"
            className="p-1.5 rounded-md text-[#374151] hover:bg-white hover:text-[#111827] disabled:opacity-35 disabled:hover:bg-transparent transition-colors"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <span className="text-xs font-mono tabular-nums text-[#374151] min-w-[48px] text-center">
            {hasDocument ? `${currentPage}/${documentInfo?.pageCount}` : '—'}
          </span>
          <button
            type="button"
            onClick={nextPage}
            disabled={!hasDocument || currentPage >= (documentInfo?.pageCount ?? 1)}
            title="Halaman berikutnya (→)"
            aria-label="Halaman berikutnya"
            className="p-1.5 rounded-md text-[#374151] hover:bg-white hover:text-[#111827] disabled:opacity-35 disabled:hover:bg-transparent transition-colors"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <span className="h-5 w-px bg-[#E5E7EB] mx-1 shrink-0" aria-hidden="true" />

        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={zoomOut}
            disabled={!hasDocument}
            title="Perkecil (Ctrl+-)"
            aria-label="Perkecil tampilan"
            className="p-1.5 rounded-md text-[#374151] hover:bg-white hover:text-[#111827] disabled:opacity-35 disabled:hover:bg-transparent transition-colors"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span className="text-xs font-mono tabular-nums text-[#111827] min-w-[46px] text-center">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={zoomIn}
            disabled={!hasDocument}
            title="Perbesar (Ctrl++)"
            aria-label="Perbesar tampilan"
            className="p-1.5 rounded-md text-[#374151] hover:bg-white hover:text-[#111827] disabled:opacity-35 disabled:hover:bg-transparent transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        <span className="h-5 w-px bg-[#E5E7EB] mx-1 shrink-0" aria-hidden="true" />

        <button
          type="button"
          onClick={() => setZoomMode('fit-width')}
          disabled={!hasDocument}
          aria-pressed={zoomMode === 'fit-width'}
          title="Sesuaikan lebar halaman"
          className={`p-1.5 rounded-md transition-colors disabled:opacity-35 ${
            zoomMode === 'fit-width' && hasDocument
              ? 'bg-white text-[#1D4ED8] border border-[#D1D5DB]'
              : 'text-[#374151] hover:bg-white border border-transparent'
          }`}
        >
          <MoveHorizontal className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={() => setZoomMode('fit-page')}
          disabled={!hasDocument}
          aria-pressed={zoomMode === 'fit-page'}
          title="Tampilkan satu halaman penuh"
          className={`p-1.5 rounded-md transition-colors disabled:opacity-35 ${
            zoomMode === 'fit-page' && hasDocument
              ? 'bg-white text-[#1D4ED8] border border-[#D1D5DB]'
              : 'text-[#374151] hover:bg-white border border-transparent'
          }`}
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>

        <span className="h-5 w-px bg-[#E5E7EB] mx-1 shrink-0" aria-hidden="true" />

        <button
          type="button"
          onClick={() => rotateView(-90)}
          disabled={!hasDocument}
          title="Putar tampilan 90° ke kiri (hanya pratinjau)"
          aria-label="Putar tampilan ke kiri"
          className="p-1.5 rounded-md text-[#374151] hover:bg-white hover:text-[#111827] disabled:opacity-35 disabled:hover:bg-transparent transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={() => rotateView(90)}
          disabled={!hasDocument}
          title="Putar tampilan 90° ke kanan (hanya pratinjau)"
          aria-label="Putar tampilan ke kanan"
          className="p-1.5 rounded-md text-[#374151] hover:bg-white hover:text-[#111827] disabled:opacity-35 disabled:hover:bg-transparent transition-colors"
        >
          <RotateCw className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
