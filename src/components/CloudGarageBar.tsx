import { User } from 'firebase/auth';
import { Cloud, CloudUpload, LogIn, LogOut, RefreshCw, Trash2, Loader2 } from 'lucide-react';
import { CloudDiagnosticSession } from '../lib/cloudSync.ts';

interface CloudGarageBarProps {
  user: User | null;
  authReady: boolean;
  cloudSessions: CloudDiagnosticSession[];
  busy: boolean;
  syncNote: string | null;
  onSignIn: () => void;
  onSignOut: () => void;
  onSaveCurrent: () => void;
  onRefresh: () => void;
  onLoadSession: (session: CloudDiagnosticSession) => void;
  onDeleteSession: (sessionId: string) => void;
}

export function CloudGarageBar({
  user,
  authReady,
  cloudSessions,
  busy,
  syncNote,
  onSignIn,
  onSignOut,
  onSaveCurrent,
  onRefresh,
  onLoadSession,
  onDeleteSession,
}: CloudGarageBarProps) {
  if (!authReady) return null;

  return (
    <section className="border-t border-[#334155]/80 pt-4 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F8FAFC]">
          <Cloud className="w-3.5 h-3.5 text-[#38BDF8]" />
          <span>Garasi Cloud</span>
        </div>

        {!user ? (
          <button
            type="button"
            disabled={busy}
            onClick={onSignIn}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold bg-[#1E293B] border border-[#334155] text-[#38BDF8] hover:border-[#38BDF8] rounded cursor-pointer disabled:opacity-50"
          >
            {busy ? <Loader2 className="w-3 h-3 animate-spin" /> : <LogIn className="w-3 h-3" />}
            <span>Masuk Google</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1 text-[11px] text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
          >
            <LogOut className="w-3 h-3" />
            <span>Keluar</span>
          </button>
        )}
      </div>

      {!user ? (
        <p className="text-[11px] text-[#94A3B8] leading-relaxed">
          Masuk dengan Google untuk menyimpan riwayat diagnosa & odometer motor ke cloud agar dapat dibuka dari HP atau laptop lain.
        </p>
      ) : (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 bg-[#1E293B]/60 border border-[#334155] rounded-md px-2.5 py-2">
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#F8FAFC] truncate">
                {user.displayName || 'Pengguna Google'}
              </p>
              <p className="text-[10px] font-mono text-[#94A3B8] truncate">{user.email}</p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                disabled={busy}
                onClick={onSaveCurrent}
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold bg-[#38BDF8] text-[#0F172A] hover:bg-[#7DD3FC] rounded cursor-pointer disabled:opacity-50"
              >
                {busy ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <CloudUpload className="w-3 h-3" />
                )}
                <span>Simpan</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={onRefresh}
                aria-label="Muat ulang riwayat cloud"
                className="p-1 text-[#94A3B8] hover:text-[#38BDF8] border border-[#334155] rounded cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className="w-3 h-3" />
              </button>
            </div>
          </div>

          {syncNote && (
            <p className="text-[11px] text-[#34D399] font-medium">{syncNote}</p>
          )}

          {cloudSessions.length > 0 && (
            <div className="space-y-1.5">
              {cloudSessions.slice(0, 5).map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-[#0F172A] border border-[#334155]/80 rounded text-[11px]"
                >
                  <button
                    type="button"
                    onClick={() => onLoadSession(s)}
                    className="flex-1 text-left min-w-0 cursor-pointer hover:text-[#38BDF8] transition-colors"
                  >
                    <p className="font-medium text-[#F8FAFC] truncate">
                      {s.motorName} · {s.topComponent}
                    </p>
                    <p className="text-[10px] font-mono text-[#94A3B8] tabular-nums">
                      {s.odometerKm.toLocaleString('id-ID')} km · {s.dateLabel}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteSession(s.id)}
                    aria-label="Hapus sesi cloud"
                    className="p-1 text-[#64748B] hover:text-[#FCA5A5] cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
