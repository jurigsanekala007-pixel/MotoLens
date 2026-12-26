import { useState } from 'react';
import { HealthStatus, MotorCategory, MotorcycleComponent, VehicleFamilyId } from '../types/motolens.ts';
import { resolveVisualAsset } from '../data/visualAssetResolver.ts';
import { MessageSquare, ArrowLeft, ShieldAlert, Wrench, Info, Columns2 } from 'lucide-react';

interface IsolatedSchematicProps {
  component: MotorcycleComponent;
  motorCategory?: MotorCategory;
  familyId?: VehicleFamilyId;
  variantConfirmed?: boolean;
  status: HealthStatus;
  faultMode: boolean;
  onExitIsolation: () => void;
  onAskAi: (compId: string, prompt?: string) => void;
}

const STATUS_META: Record<HealthStatus, { label: string; color: string; symbol: string }> = {
  CRITICAL: { label: 'Kemungkinan Rusak', color: 'var(--color-danger-700)', symbol: '✖' },
  WARNING: { label: 'Perlu Cek / Servis', color: 'var(--color-warning-700)', symbol: '▲' },
  HEALTHY: { label: 'Kondisi Normal', color: 'var(--color-success-700)', symbol: '●' },
  NEUTRAL: { label: 'Belum Didiagnosa', color: 'var(--color-text-muted)', symbol: '○' },
};

export function IsolatedSchematic({
  component,
  motorCategory,
  familyId,
  variantConfirmed,
  status,
  faultMode,
  onExitIsolation,
  onAskAi,
}: IsolatedSchematicProps) {
  const meta = STATUS_META[status];
  const asset = resolveVisualAsset({
    componentId: component.id,
    category: motorCategory,
    familyId,
    variantConfirmed,
  });
  const imgSrc = asset.src;
  const [imgFailed, setImgFailed] = useState(false);
  const [compareMode, setCompareMode] = useState(false);

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6 bg-[var(--color-canvas)]">
      <div className="max-w-3xl mx-auto space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onExitIsolation}
            className="inline-flex items-center gap-2 min-h-[40px] text-sm text-[var(--color-text-muted)] hover:text-[var(--color-text)] cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary-600)] rounded"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke tampilan motor</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-pressed={compareMode}
              onClick={() => setCompareMode((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[40px] rounded text-xs font-medium border cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary-600)] ${
                compareMode
                  ? 'bg-[var(--color-primary-100)] border-[var(--color-primary-600)] text-[var(--color-primary-600)]'
                  : 'bg-[var(--color-surface)] border-[var(--color-border)] text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
              }`}
            >
              <Columns2 className="w-3.5 h-3.5" />
              <span>{compareMode ? 'Tutup Perbandingan' : 'Bandingkan Normal vs Rusak'}</span>
            </button>

            <span
              className="text-xs font-medium font-mono"
              style={{ color: meta.color }}
            >
              {meta.symbol} {meta.label}
            </span>
          </div>
        </div>

        <div className="border border-[var(--color-border)] rounded-lg bg-[var(--color-surface)]/60 p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1">
            <div>
              <p className="text-xs text-[var(--color-text-muted)]">{component.systemLabel}</p>
              <h2 className="font-display text-xl font-bold text-[var(--color-text)]">
                {component.name}
              </h2>
            </div>
            <p className="text-xs font-mono text-[var(--color-text-muted)]">
              Estimasi: <span className="text-[var(--color-text)]">{component.estimatedCostIdr}</span>
            </p>
          </div>

          {/* Photorealistic Part Cutaway Showcase (or Split Normal vs Fault) */}
          {compareMode ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-lg overflow-hidden bg-[var(--color-surface)] border border-[var(--color-border)] p-3 space-y-2">
                <div className="flex items-center justify-between text-xs font-mono text-[var(--color-text)]">
                  <span>● KONDISI NORMAL</span>
                  <span>Acuan Optimal</span>
                </div>
                {!imgFailed && (
                  <img
                    src={imgSrc}
                    alt={`${component.name} kondisi normal`}
                    referrerPolicy="no-referrer"
                    className="w-full h-44 object-contain bg-[var(--color-surface)] rounded"
                  />
                )}
                <p className="text-xs text-[#CBD5E1] leading-relaxed">{component.functionText}</p>
                <p className="text-[11px] font-mono text-[var(--color-text)]">Batas: {component.serviceLimit}</p>
              </div>
              <div className="rounded-lg overflow-hidden bg-[var(--color-surface)] border border-[var(--color-danger-700)]/50 p-3 space-y-2">
                <div className="flex items-center justify-between text-xs font-mono text-[var(--color-danger-700)]">
                  <span>▲ INDIKASI BERMASALAH</span>
                  <span>Perlu Cek Fisik</span>
                </div>
                {!imgFailed && (
                  <img
                    src={imgSrc}
                    alt={`${component.name} indikasi bermasalah`}
                    referrerPolicy="no-referrer"
                    className="w-full h-44 object-contain bg-[var(--color-surface)] rounded"
                    style={{ filter: 'contrast(1.12) saturate(0.75) sepia(0.25)' }}
                  />
                )}
                <ul className="text-xs text-[var(--color-danger-700)] space-y-1">
                  {component.symptoms.slice(0, 3).map((sym) => (
                    <li key={sym}>· {sym}</li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <div className="relative rounded-lg overflow-hidden bg-[var(--color-surface)] border border-[var(--color-border)]">
            {!imgFailed ? (
              <img
                src={imgSrc}
                alt={`Ilustrasi teknis potongan melintang ${component.name}`}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-64 sm:h-80 object-contain bg-[var(--color-surface)] block"
                style={{
                  filter: faultMode ? 'contrast(1.06) saturate(0.92)' : 'contrast(1.03)',
                }}
              />
            ) : (
              <div className="w-full h-64 sm:h-80 flex flex-col items-center justify-center bg-[var(--color-surface)] text-[#94A3B8] text-sm">
                <Wrench className="w-8 h-8 mb-2 text-[#38BDF8]" />
                <span>{component.name}</span>
              </div>
            )}

            {/* Conceptual Illustration Label (Dual Visual Standard & Resolver Tier) */}
            <div className="absolute top-2.5 left-2.5 right-2.5 flex flex-wrap items-center justify-between gap-1.5 pointer-events-none">
              <span className="px-2 py-0.5 rounded bg-[var(--color-surface)]/85 border border-[#334155] text-[10px] font-mono text-[#CBD5E1]">
                {asset.badgeLabel}
              </span>
              <span className="px-2 py-0.5 rounded bg-[var(--color-surface)]/85 border border-[#334155] text-[10px] font-mono text-[#94A3B8]">
                {asset.matchLabel}
              </span>
            </div>

            {/* Measured contrast overlay for condition readout */}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0F172A]/95 via-[#0F172A]/60 to-transparent px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-mono text-[#F8FAFC]">
                {faultMode ? 'Simulasi: Kondisi Bermasalah / Perlu Servis' : 'Simulasi: Kondisi Normal'}
              </span>
              <span
                className="font-mono font-semibold"
                style={{ color: faultMode ? '#FCA5A5' : '#6EE7B7' }}
              >
                {faultMode ? '▲ Cek Fisik & Ukur' : '● Spesifikasi Optimal'}
              </span>
            </div>
          </div>
          )}
          <p className="text-[11px] font-mono text-[#94A3B8]">
            Resolusi aset: {asset.sourceNote} ({asset.licenseNote})
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#334155]">
            <div className="space-y-1">
              <p className="text-xs text-[#94A3B8]">Fungsi Utama</p>
              <p className="text-sm text-[#F8FAFC] leading-relaxed">
                {component.functionText}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-[#94A3B8]">Pemeriksaan Cepat</p>
              <p className="text-sm text-[#F8FAFC] leading-relaxed">
                {component.quickCheck}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[#334155]">
            <div>
              <p className="text-xs text-[#94A3B8]">Batas Servis (Acuan Umum)</p>
              <p className="text-sm font-mono text-[#38BDF8] mt-0.5 tabular-nums">
                {component.serviceLimit}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#94A3B8]">Torsi Pengencangan (Acuan Umum)</p>
              <p className="text-sm font-mono text-[#F8FAFC] mt-0.5 tabular-nums">
                {component.torqueSpec}
              </p>
            </div>
          </div>

          <p className="text-[11px] text-[#94A3B8] inline-flex items-start gap-1.5">
            <Info className="w-3.5 h-3.5 text-[#38BDF8] shrink-0 mt-0.5" />
            <span>
              Nilai di atas adalah acuan umum bengkel. Cocokkan kembali dengan buku manual servis resmi sesuai tahun dan varian motor Anda.
            </span>
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[#334155]">
            <div>
              <p className="text-xs text-[#94A3B8] mb-1.5 inline-flex items-center gap-1.5">
                <Wrench className="w-3.5 h-3.5" /> Alat yang Dibutuhkan
              </p>
              <ul className="text-sm text-[#F8FAFC] space-y-1">
                {component.tools.map((tool) => (
                  <li key={tool} className="flex items-start gap-2">
                    <span className="text-[#94A3B8]">·</span>
                    <span>{tool}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-xs text-[#94A3B8] mb-1.5 inline-flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 text-[#F59E0B]" /> Peringatan Keselamatan
              </p>
              <p className="text-sm text-[#FDE68A] leading-relaxed">
                {component.safetyNote}
              </p>
            </div>
          </div>

          <div className="pt-3 border-t border-[#334155] flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                onAskAi(
                  component.id,
                  `Jelaskan langkah membongkar, mengecek, dan mengatasi kerusakan pada ${component.name} beserta estimasi biayanya.`
                )
              }
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#38BDF8] text-[#0F172A] hover:bg-[#7DD3FC] rounded-md transition-colors cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              Panduan Perbaikan AI
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
