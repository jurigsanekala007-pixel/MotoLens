import { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall.ts';

const DISMISS_KEY = 'motolens_pwa_dismissed_v1';

export function PWAInstallBanner() {
  const { isInstallable, isInstalled, isIOS, promptInstall } = usePWAInstall();
  const [dismissed, setDismissed] = useState(() => {
    try {
      return localStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled || dismissed || (!isInstallable && !isIOS)) {
    return null;
  }

  const handleDismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // Ignore storage error
    }
  };

  return (
    <>
      <div className="fixed bottom-3 right-3 z-40 max-w-xs bg-[#1E293B] border border-[#334155] rounded-lg px-3 py-2.5 shadow-xl flex items-center gap-3">
        <button
          type="button"
          onClick={async () => {
            if (isIOS && !isInstallable) {
              setShowIOSGuide(true);
            } else {
              await promptInstall();
            }
          }}
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#38BDF8] hover:text-[#7DD3FC] cursor-pointer whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span>Pasang MotoLens di HP</span>
        </button>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Tutup saran pasang aplikasi"
          className="p-0.5 text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="bg-[#1E293B] border border-[#334155] rounded-lg p-5 max-w-sm w-full space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-[#F8FAFC]">
                Pasang di iPhone / iPad
              </h3>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Tutup panduan"
                className="text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ol className="text-xs text-[#CBD5E1] space-y-2 list-decimal list-inside leading-relaxed">
              <li>
                Ketuk tombol <Share className="w-3.5 h-3.5 inline text-[#38BDF8] mx-0.5" /> Bagikan di Safari.
              </li>
              <li>Pilih menu <span className="text-[#F8FAFC] font-medium">Tambah ke Layar Utama</span>.</li>
              <li>Ketuk <span className="text-[#F8FAFC] font-medium">Tambah</span> untuk membuka seperti aplikasi.</li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full py-2 text-xs font-semibold bg-[#38BDF8] text-[#0F172A] rounded hover:bg-[#7DD3FC] cursor-pointer"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </>
  );
}
