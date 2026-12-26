import { useState } from 'react';
import { HealthStatus, MotorCategory, MotorcycleComponent, VehicleFamilyId } from '../types/motolens.ts';
import { resolveVisualAsset } from '../data/visualAssetResolver.ts';
import { MessageSquare, ArrowLeft, ShieldAlert, Wrench, Info } from 'lucide-react';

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
  CRITICAL: { label: 'Kemungkinan Rusak', color: '#EF4444', symbol: '✖' },
  WARNING: { label: 'Perlu Cek / Servis', color: '#F59E0B', symbol: '▲' },
  HEALTHY: { label: 'Kondisi Normal', color: '#10B981', symbol: '●' },
  NEUTRAL: { label: 'Belum Didiagnosa', color: '#38BDF8', symbol: '○' },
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

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6 bg-[#0F172A]">
      <div className="max-w-3xl mx-auto space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onExitIsolation}
            className="inline-flex items-center gap-2 text-sm text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke tampilan motor</span>
          </button>

          <span
            className="text-xs font-medium font-mono"
            style={{ color: meta.color }}
          >
            {meta.symbol} {meta.label}
          </span>
        </div>

        <div className="border border-[#334155] rounded-lg bg-[#1E293B]/60 p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1">
            <div>
              <p className="text-xs text-[#94A3B8]">{component.systemLabel}</p>
              <h2 className="font-display text-xl font-bold text-[#F8FAFC]">
                {component.name}
              </h2>
            </div>
            <p className="text-xs font-mono text-[#94A3B8]">
              Estimasi: <span className="text-[#F8FAFC]">{component.estimatedCostIdr}</span>
            </p>
          </div>

          {/* Photorealistic Part Cutaway Showcase */}
          <div className="relative rounded-lg overflow-hidden bg-[#0F172A] border border-[#334155]">
            {!imgFailed ? (
              <img
                src={imgSrc}
                alt={`Ilustrasi teknis potongan melintang ${component.name}`}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-64 sm:h-80 object-contain bg-[#0F172A] block"
                style={{
                  filter: faultMode ? 'contrast(1.06) saturate(0.92)' : 'contrast(1.03)',
                }}
              />
            ) : (
              <div className="w-full h-64 sm:h-80 flex flex-col items-center justify-center bg-gradient-to-br from-[#0F172A] to-[#1E293B] text-[#94A3B8] text-sm">
                <Wrench className="w-8 h-8 mb-2 text-[#38BDF8]" />
                <span>{component.name}</span>
              </div>
            )}

            {/* Conceptual Illustration Label (Dual Visual Standard & Resolver Tier) */}
            <div className="absolute top-2.5 left-2.5 right-2.5 flex flex-wrap items-center justify-between gap-1.5 pointer-events-none">
              <span className="px-2 py-0.5 rounded bg-[#0F172A]/85 border border-[#334155] text-[10px] font-mono text-[#CBD5E1]">
                {asset.badgeLabel}
              </span>
              <span className="px-2 py-0.5 rounded bg-[#0F172A]/85 border border-[#334155] text-[10px] font-mono text-[#94A3B8]">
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
