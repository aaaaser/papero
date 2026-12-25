import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Eye, EyeOff, Lock, X } from 'lucide-react';
import { useStudioStore } from '@/src/store/useStudioStore';

export function PasswordModal() {
  const passwordRequest = useStudioStore((s) => s.passwordRequest);
  const submitPassword = useStudioStore((s) => s.submitPassword);
  const cancelPassword = useStudioStore((s) => s.cancelPassword);

  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!passwordRequest) {
      setPassword('');
      setShowPassword(false);
      return;
    }
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 20);
    return () => window.clearTimeout(timer);
  }, [passwordRequest]);

  useEffect(() => {
    if (!passwordRequest) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        cancelPassword();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [passwordRequest, cancelPassword]);

  if (!passwordRequest) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!password) return;
    submitPassword(password);
    setPassword('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="password-modal-title"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm bg-white border border-[#E5E7EB] rounded-lg shadow-lg overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#E5E7EB]">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-[#374151]" />
            <h2 id="password-modal-title" className="text-sm font-semibold text-[#111827]">
              Dokumen Terproteksi
            </h2>
          </div>
          <button
            type="button"
            onClick={cancelPassword}
            aria-label="Batalkan pembukaan dokumen"
            className="p-1.5 rounded-md text-[#6B7280] hover:text-[#111827] hover:bg-[#F3F4F6] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-4 space-y-3 text-xs">
          <p className="text-[#4B5563] leading-relaxed">
            Masukkan kata sandi untuk membuka{' '}
            <span className="font-medium text-[#111827] break-all">
              {passwordRequest.fileName}
            </span>
            . Kata sandi hanya diproses secara lokal di perangkat ini.
          </p>

          <div className="space-y-1.5">
            <label htmlFor="pdf-password-input" className="block font-medium text-[#374151]">
              Kata Sandi
            </label>
            <div className="relative">
              <input
                ref={inputRef}
                id="pdf-password-input"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="off"
                placeholder="Masukkan kata sandi PDF"
                className="w-full pr-9 pl-3 py-2 text-xs text-[#111827] bg-[#F7F8FA] border border-[#D1D5DB] rounded-md"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#6B7280] hover:text-[#111827]"
              >
                {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>
            {passwordRequest.isIncorrectAttempt && (
              <p className="text-[#B91C1C]" role="alert">
                Kata sandi salah. Silakan coba lagi.
              </p>
            )}
          </div>
        </div>

        <div className="px-5 py-3 bg-[#F7F8FA] border-t border-[#E5E7EB] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={cancelPassword}
            className="px-3.5 py-1.5 text-xs font-medium text-[#374151] bg-white border border-[#D1D5DB] rounded-md hover:bg-[#F3F4F6] transition-colors"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={!password}
            className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#111827] rounded-md hover:bg-[#1F2937] disabled:opacity-40 transition-colors"
          >
            Buka Dokumen
          </button>
        </div>
      </form>
    </div>
  );
}
