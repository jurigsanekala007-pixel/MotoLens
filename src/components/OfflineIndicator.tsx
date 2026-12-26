import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

export function OfflineIndicator() {
  const [isOffline, setIsOffline] = useState(!navigator.onLine);

  useEffect(() => {
    const onOffline = () => setIsOffline(true);
    const onOnline = () => setIsOffline(false);
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, []);

  if (!isOffline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-3 left-3 z-50 inline-flex items-center gap-2 px-3 py-2 bg-[#451A03] border border-[#F59E0B]/60 rounded-lg text-xs text-[#FDE68A] shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" />
      <span>Mode Offline · Panduan & referensi MIL tetap aktif</span>
    </div>
  );
}
