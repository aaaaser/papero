import { useEffect, useRef, type ChangeEvent } from 'react';
import { X } from 'lucide-react';
import { TopNavigation } from '@/src/components/layout/TopNavigation';
import { EditingToolbar } from '@/src/components/layout/EditingToolbar';
import { DocumentSidebar } from '@/src/components/layout/DocumentSidebar';
import { PropertiesPanel } from '@/src/components/layout/PropertiesPanel';
import { StatusBar } from '@/src/components/layout/StatusBar';
import { PdfWorkspace } from '@/src/components/workspace/PdfWorkspace';
import { ShortcutModal } from '@/src/components/common/ShortcutModal';
import { PasswordModal } from '@/src/components/common/PasswordModal';
import { useStudioStore } from '@/src/store/useStudioStore';

export default function App() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const openFile = useStudioStore((s) => s.openFile);
  const notice = useStudioStore((s) => s.notice);
  const passwordRequest = useStudioStore((s) => s.passwordRequest);
  const dismissNotice = useStudioStore((s) => s.dismissNotice);
  const toggleSidebar = useStudioStore((s) => s.toggleSidebar);
  const toggleProperties = useStudioStore((s) => s.toggleProperties);
  const setActiveTool = useStudioStore((s) => s.setActiveTool);
  const zoomIn = useStudioStore((s) => s.zoomIn);
  const zoomOut = useStudioStore((s) => s.zoomOut);
  const resetView = useStudioStore((s) => s.resetView);
  const nextPage = useStudioStore((s) => s.nextPage);
  const previousPage = useStudioStore((s) => s.previousPage);

  const triggerOpenDialog = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void openFile(file);
    }
    e.target.value = '';
  };

  // Auto-dismiss info notices quietly without blocking the workspace.
  useEffect(() => {
    if (!notice || notice.tone === 'error') return;
    const timer = window.setTimeout(() => {
      dismissNotice();
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [notice, dismissNotice]);

  // Global keyboard shortcuts for desktop PDF workflows.
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'o') {
        e.preventDefault();
        triggerOpenDialog();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        toggleSidebar();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'i') {
        e.preventDefault();
        toggleProperties();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && (e.key === '=' || e.key === '+')) {
        e.preventDefault();
        zoomIn();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key === '-') {
        e.preventDefault();
        zoomOut();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key === '0') {
        e.preventDefault();
        resetView();
        return;
      }

      if (e.key === 'Escape' && notice && !passwordRequest) {
        dismissNotice();
        return;
      }

      if (isTyping || e.ctrlKey || e.metaKey || e.altKey || passwordRequest) return;

      if (e.key.toLowerCase() === 'v') {
        setActiveTool('select');
      } else if (e.key.toLowerCase() === 'h') {
        setActiveTool('hand');
      } else if (e.key === 'ArrowRight') {
        nextPage();
      } else if (e.key === 'ArrowLeft') {
        previousPage();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    toggleSidebar,
    toggleProperties,
    zoomIn,
    zoomOut,
    resetView,
    setActiveTool,
    nextPage,
    previousPage,
    notice,
    passwordRequest,
    dismissNotice,
  ]);

  return (
    <div className="h-screen w-screen flex flex-col bg-[#F1F2F4] text-[#111827] overflow-hidden">
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={handleFileChange}
        aria-hidden="true"
      />

      <TopNavigation onOpenFileClick={triggerOpenDialog} />
      <EditingToolbar />

      <div className="flex-1 flex min-h-0 min-w-0 overflow-hidden">
        <DocumentSidebar />
        <PdfWorkspace onOpenFileClick={triggerOpenDialog} />
        <PropertiesPanel />
      </div>

      <StatusBar />
      <ShortcutModal />
      <PasswordModal />

      {notice && (
        <div
          role={notice.tone === 'error' ? 'alert' : 'status'}
          className={`fixed bottom-10 right-4 z-40 max-w-sm bg-white border rounded-md shadow-md px-3.5 py-2.5 flex items-start gap-3 text-xs ${
            notice.tone === 'error' ? 'border-[#FECACA]' : 'border-[#E5E7EB]'
          }`}
        >
          <div className="min-w-0 flex-1 space-y-0.5">
            <p
              className={`font-medium ${
                notice.tone === 'error' ? 'text-[#991B1B]' : 'text-[#111827]'
              }`}
            >
              {notice.message}
            </p>
            {notice.detail && (
              <p className="text-[#6B7280] leading-snug">{notice.detail}</p>
            )}
          </div>
          <button
            type="button"
            onClick={dismissNotice}
            aria-label="Tutup pemberitahuan"
            className="p-0.5 text-[#6B7280] hover:text-[#111827] rounded"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
