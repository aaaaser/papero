import { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import type { PdfOutlineNode } from '@/src/types/pdf';
import { useStudioStore } from '@/src/store/useStudioStore';

interface OutlineItemProps {
  node: PdfOutlineNode;
  depth: number;
}

function OutlineItem({ node, depth }: OutlineItemProps) {
  const [expanded, setExpanded] = useState(depth < 1);
  const setCurrentPage = useStudioStore((s) => s.setCurrentPage);
  const hasChildren = node.children.length > 0;

  const handleNavigate = () => {
    if (node.pageNumber) {
      setCurrentPage(node.pageNumber);
      const el = document.getElementById(`pdf-page-${node.pageNumber}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div>
      <div
        className="flex items-center gap-1 py-1.5 pr-2 rounded-md hover:bg-[#F3F4F6] transition-colors"
        style={{ paddingLeft: `${8 + depth * 12}px` }}
      >
        {hasChildren ? (
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-label={expanded ? 'Ciutkan bagian' : 'Perluas bagian'}
            className="p-0.5 text-[#6B7280] hover:text-[#111827] shrink-0"
          >
            {expanded ? (
              <ChevronDown className="w-3.5 h-3.5" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5" />
            )}
          </button>
        ) : (
          <span className="w-4 shrink-0" aria-hidden="true" />
        )}

        <button
          type="button"
          onClick={handleNavigate}
          disabled={!node.pageNumber}
          className="flex-1 min-w-0 flex items-center justify-between gap-2 text-left text-xs text-[#374151] hover:text-[#111827] disabled:text-[#9CA3AF]"
        >
          <span className="truncate">{node.title}</span>
          {node.pageNumber && (
            <span className="font-mono text-[11px] text-[#6B7280] tabular-nums shrink-0">
              {node.pageNumber}
            </span>
          )}
        </button>
      </div>

      {hasChildren && expanded && (
        <div>
          {node.children.map((child) => (
            <OutlineItem key={child.id} node={child} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

export function OutlineTree() {
  const documentInfo = useStudioStore((s) => s.documentInfo);

  if (!documentInfo) {
    return (
      <div className="p-4 text-xs text-[#6B7280] leading-relaxed">
        Daftar isi atau bookmark PDF akan dibaca secara lokal saat dokumen dibuka.
      </div>
    );
  }

  if (documentInfo.outline.length === 0) {
    return (
      <div className="p-4 text-xs text-[#6B7280] leading-relaxed">
        Dokumen ini tidak memiliki struktur bookmark atau outline.
      </div>
    );
  }

  return (
    <div className="p-2 space-y-0.5">
      {documentInfo.outline.map((node) => (
        <OutlineItem key={node.id} node={node} depth={0} />
      ))}
    </div>
  );
}
