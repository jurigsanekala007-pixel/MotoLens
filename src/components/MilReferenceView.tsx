import { useEffect, useState } from 'react';
import { MIL_CODES, getComponentById } from '../data/motorData.ts';
import { MilCode, MotorBrand } from '../types/motolens.ts';
import { Play, Square, ArrowRight, Search } from 'lucide-react';

interface MilReferenceViewProps {
  onSelectMilForVisual: (code: MilCode) => void;
}

export function MilReferenceView({ onSelectMilForVisual }: MilReferenceViewProps) {
  const [query, setQuery] = useState('');
  const [brandFilter, setBrandFilter] = useState<MotorBrand | 'all'>('all');
  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const [lampLit, setLampLit] = useState(false);

  useEffect(() => {
    if (!playingKey) {
      setLampLit(false);
      return;
    }
    const target = MIL_CODES.find((m) => `${m.brand}-${m.code}` === playingKey);
    if (!target || !target.blinkPattern) return;

    const { long, short } = target.blinkPattern;
    const sequence: { on: boolean; ms: number }[] = [];
    for (let i = 0; i < long; i++) {
      sequence.push({ on: true, ms: 900 });
      sequence.push({ on: false, ms: 400 });
    }
    for (let i = 0; i < short; i++) {
      sequence.push({ on: true, ms: 300 });
      sequence.push({ on: false, ms: 300 });
    }
    sequence.push({ on: false, ms: 1200 });

    let idx = 0;
    let timer: number;
    const run = () => {
      const step = sequence[idx];
      setLampLit(step.on);
      idx = (idx + 1) % sequence.length;
      timer = window.setTimeout(run, step.ms);
    };
    run();

    return () => window.clearTimeout(timer);
  }, [playingKey]);

  const filtered = MIL_CODES.filter((item) => {
    if (brandFilter !== 'all' && item.brand !== brandFilter) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      item.code.toLowerCase().includes(q) ||
      (item.obd2 && item.obd2.toLowerCase().includes(q)) ||
      item.title.toLowerCase().includes(q) ||
      item.cause.toLowerCase().includes(q)
    );
  });

  const activeBlinkItem = MIL_CODES.find((m) => `${m.brand}-${m.code}` === playingKey);

  return (
    <div className="h-full overflow-y-auto px-4 sm:px-6 py-6 bg-[#0F172A]">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#F8FAFC] tracking-tight">
              Dekoder Kode Kedipan MIL & OBD2
            </h1>
            <p className="text-sm text-[#94A3B8] mt-1">
              Referensi universal kode kedipan injeksi & OBD2 (aktif offline). Arti angka kedipan dapat berbeda antar sistem injeksi.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-[#1E293B] border border-[#334155] rounded-md">
              {(
                [
                  { id: 'all', label: 'Semua' },
                  { id: 'honda', label: 'Honda (Sistem A)' },
                  { id: 'yamaha', label: 'Yamaha (Sistem B)' },
                  { id: 'suzuki', label: 'Suzuki' },
                  { id: 'kawasaki', label: 'Kawasaki' },
                ] as { id: MotorBrand | 'all'; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setBrandFilter(tab.id)}
                  className={`px-3 py-1 text-xs font-medium rounded cursor-pointer transition-colors ${
                    brandFilter === tab.id
                      ? 'bg-[#38BDF8] text-[#0F172A] font-semibold'
                      : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-60">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari kode (12, P0130, CKP)..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-[#1E293B] border border-[#334155] rounded-md text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:border-[#38BDF8]"
              />
            </div>
          </div>
        </div>

        {/* Interactive MIL Lamp Simulator Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-lg bg-[#1E293B]/70 border border-[#334155]">
          <div className="flex items-center gap-3.5">
            <div
              className={`w-9 h-9 rounded-full border-2 flex items-center justify-center transition-all duration-150 ${
                lampLit
                  ? 'bg-[#F59E0B] border-[#FDE68A] shadow-[0_0_20px_rgba(245,158,11,0.85)]'
                  : 'bg-[#0F172A] border-[#475569]'
              }`}
              aria-label="Lampu indikator MIL"
            >
              <span className={`text-[10px] font-mono font-bold ${lampLit ? 'text-[#0F172A]' : 'text-[#64748B]'}`}>
                MIL
              </span>
            </div>
            <div>
              <p className="text-sm font-semibold text-[#F8FAFC]">
                {activeBlinkItem
                  ? `Simulasi ${activeBlinkItem.systemTag} · Kode ${activeBlinkItem.code}`
                  : 'Simulator Lampu Indikator MIL'}
              </p>
              <p className="text-xs text-[#94A3B8]">
                {activeBlinkItem?.blinkPattern
                  ? `${activeBlinkItem.blinkPattern.long}x panjang · ${activeBlinkItem.blinkPattern.short}x pendek`
                  : 'Klik "Putar Pola" pada kode di bawah untuk mencocokkan kedipan di speedometer.'}
              </p>
            </div>
          </div>
          {playingKey && (
            <button
              type="button"
              onClick={() => setPlayingKey(null)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#0F172A] border border-[#334155] text-[#F8FAFC] hover:border-[#EF4444] rounded cursor-pointer"
            >
              <Square className="w-3 h-3" /> Hentikan
            </button>
          )}
        </div>

        {/* Clean Table */}
        <div className="overflow-x-auto border border-[#334155] rounded-lg bg-[#1E293B]/40">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#334155] text-xs text-[#94A3B8]">
                <th className="py-3 px-4 font-semibold">Sistem & Kode</th>
                <th className="py-3 px-4 font-semibold">Komponen & Judul</th>
                <th className="py-3 px-4 font-semibold">Penyebab Umum</th>
                <th className="py-3 px-4 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#334155]/60">
              {filtered.map((item) => {
                const rowKey = `${item.brand}-${item.code}`;
                const comp = getComponentById(item.componentId);
                const isPlaying = playingKey === rowKey;
                return (
                  <tr key={rowKey} className="hover:bg-[#1E293B]/60 transition-colors">
                    <td className="py-3.5 px-4 align-top whitespace-nowrap">
                      <div className="text-[11px] font-mono text-[#94A3B8]">
                        {item.systemTag}
                      </div>
                      <div className="font-mono font-semibold text-[#F8FAFC] tabular-nums">
                        {item.code} <span className="text-[#64748B]">/</span>{' '}
                        <span className="text-[#38BDF8]">{item.obd2}</span>
                      </div>
                      <div className={`text-[11px] font-mono mt-0.5 ${item.severity === 'CRITICAL' ? 'text-[#FCA5A5]' : 'text-[#FCD34D]'}`}>
                        {item.severity === 'CRITICAL' ? '✖ Kritis' : '▲ Perlu Cek'}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 align-top">
                      <div className="font-medium text-[#F8FAFC]">{item.title}</div>
                      {comp && (
                        <div className="text-xs text-[#94A3B8] mt-0.5">{comp.name}</div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 align-top max-w-md">
                      <p className="text-xs text-[#CBD5E1] leading-relaxed">{item.cause}</p>
                      <p className="text-xs text-[#94A3B8] mt-1">Tindakan: {item.action}</p>
                    </td>
                    <td className="py-3.5 px-4 align-top text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setPlayingKey(isPlaying ? null : rowKey)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded border cursor-pointer ${
                            isPlaying
                              ? 'bg-[#F59E0B]/20 border-[#F59E0B] text-[#FDE68A]'
                              : 'bg-[#0F172A] border-[#334155] text-[#CBD5E1] hover:border-[#F59E0B]'
                          }`}
                        >
                          {isPlaying ? <Square className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                          {isPlaying ? 'Stop' : 'Putar Pola'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectMilForVisual(item)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded bg-[#38BDF8] text-[#0F172A] hover:bg-[#7DD3FC] cursor-pointer"
                        >
                          Visual <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <p className="text-sm text-[#94A3B8] text-center py-8">
              Tidak ada kode MIL/OBD2 yang cocok dengan pencarian "{query}".
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
