import { useEffect } from 'react';
import { X } from 'lucide-react';
import { useStudioStore } from '@/src/store/useStudioStore';

const SHORTCUTS = [
  { keys: 'Ctrl + O', action: 'Buka dokumen PDF lokal' },
  { keys: 'Ctrl + B', action: 'Tampilkan atau sembunyikan sidebar dokumen' },
  { keys: 'Ctrl + I', action: 'Tampilkan atau sembunyikan panel properti' },
  { keys: 'V / H', action: 'Beralih antara alat Pilih dan Geser Kanvas' },
  { keys: 'Ctrl + + / -', action: 'Perbesar atau perkecil tampilan halaman' },
  { keys: 'Ctrl + 0', action: 'Reset tampilan ke pas lebar workspace' },
  { keys: '← / →', action: 'Pindah ke halaman sebelumnya atau berikutnya' },
  { keys: 'Esc', action: 'Tutup dialog pintasan atau notifikasi' },
];

export function ShortcutModal() {
  const open = useStudioStore((s) => s.shortcutsModalOpen);
  const setOpen = useStudioStore((s) => s.setShortcutsModalOpen);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, setOpen]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shortcut-modal-title"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-md bg-white border border-[#E5E7EB] rounded-lg shadow-lg overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#E5E7EB]">
          <h2 id="shortcut-modal-title" className="text-sm font-semibold text-[#111827]">
            Pintasan Keyboard
          </h2>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Tutup pintasan keyboard"
            className="p-1.5 rounded-md text-[#6B7280] hover:text-[#111827] hover:bg-[#F3F4F6] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="divide-y divide-[#F3F4F6] px-5 py-2">
          {SHORTCUTS.map((item) => (
            <div key={item.keys} className="flex items-center justify-between gap-4 py-2.5 text-xs">
              <span className="text-[#374151]">{item.action}</span>
              <kbd className="font-mono text-[11px] text-[#111827] bg-[#F3F4F6] border border-[#E5E7EB] rounded px-2 py-0.5 whitespace-nowrap shrink-0 tabular-nums">
                {item.keys}
              </kbd>
            </div>
          ))}
        </div>

        <div className="px-5 py-3 bg-[#F7F8FA] border-t border-[#E5E7EB] text-right">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#111827] rounded-md hover:bg-[#1F2937] transition-colors"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
