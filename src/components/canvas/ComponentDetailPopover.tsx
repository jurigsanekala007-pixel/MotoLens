import { useState } from 'react';
import { getPartImage } from '../../data/visualAssets.ts';
import type {
  HealthStatus,
  MotorCategory,
  MotorcycleComponent,
} from '../../types/motolens.ts';
import { Layers, MessageSquare, ShieldAlert, Wrench, X } from 'lucide-react';

type CardTab = 'ringkasan' | 'gejala' | 'servis' | 'perbandingan' | 'panduan';

const STATUS_COLOR: Record<HealthStatus, string> = {
  CRITICAL: '#EF4444',
  WARNING: '#F59E0B',
  HEALTHY: '#10B981',
  NEUTRAL: '#38BDF8',
};

// Breakpoint mobile
const isMobile = typeof window !== 'undefined' && window.innerWidth < 640;

const STATUS_LABEL: Record<HealthStatus, string> = {
  CRITICAL: '✖ Kemungkinan Rusak',
  WARNING: '▲ Perlu Cek',
  HEALTHY: '● Normal',
  NEUTRAL: '○ Komponen',
};

// Icon sederhana per tipe komponen
const COMPONENT_ICONS: Record<string, string> = {
  fuel_injector_assy: 'FuelPump',
  fuel_pump_module: 'FuelPump',
  spark_plug: 'SparkPlug',
  ignition_coil: 'SparkPlug',
  cvt_unit: 'Cog',
  throttle_body: 'Gear',
  air_filter: 'Leaf',
  o2_sensor: 'Sensor',
  engine_oil: 'Droplet',
  crank_piston: 'Engine',
  brake_system: 'Shield',
  abs_system: 'Shield',
  smart_key_immobilizer: 'Key',
  vva_actuator: 'Zap',
};

interface ComponentDetailPopoverProps {
  component: MotorcycleComponent;
  motorCategory: MotorCategory;
  status: HealthStatus;
  onClose: () => void;
  onAskAi: (id: string, prompt: string) => void;
  onOpenIsolation: () => void;
}

export function ComponentDetailPopover({
  component,
  motorCategory,
  status,
  onClose,
  onAskAi,
  onOpenIsolation,
}: ComponentDetailPopoverProps) {
  const [cardTab, setCardTab] = useState<CardTab>('ringkasan');

  return (
    <div className="absolute bottom-3 left-3 z-20 w-full sm:w-[400px] bg-[#1E293B] border border-[#334155] rounded-lg p-3 sm:p-3.5 ${
      isMobile ? 'max-w-full' : ''
    }">
      <div className="flex items-start gap-3">
        <img
          src={getPartImage(component.id, motorCategory)}
          alt={component.name}
          referrerPolicy="no-referrer"
          className="w-16 h-14 object-cover rounded border border-[#334155] bg-[#0F172A] shrink-0"
        />
        <div className="flex-1 min-w-0">
          <p className="text-[10px] font-mono text-[#64748B]">
            <span className="text-[#38BDF8] font-medium">Visual: </span>{component.name}
          </p>
          <p className="text-[10px] font-mono text-[#64748B] opacity-75">
            <span className="text-[#7DD3FC] font-medium">Fungsi: </span>{component.functionText}
          </p>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[0.7em] font-bold rounded bg-[#1E293B] border border-[#334155] px-2 py-0.5 text-[10px]">
              {STATUS_LABEL[status]}
            </span>
            {component.id && (
              <span className="text-[0.65em] rounded bg-[#1E293B]/50 border border-[#38BDF8]/50 px-1.5 py-0.5 text-[0.85em] text-[#38BDF8]">
                {COMPONENT_ICONS[component.id] || '•'}
              </span>
            )}
          </div>
          <p className="text-[10px] font-mono text-[#64748B] opacity-75">
            <span className="text-[#38BDF8] font-medium">Siklus Udara: </span>Intake & Kompresi
          </p>
          <p
            className="text-[11px] font-mono"
            style={{ color: STATUS_COLOR[status] }}
          >
            {STATUS_LABEL[status]} · {component.systemLabel}
          </p>
          <h3 className="font-display text-sm font-bold text-[#F8FAFC] mt-0.5 truncate">
            {component.name}
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup kartu komponen"
          className="p-1 text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex items-center gap-4 border-b border-[#334155] mt-2.5 text-[11px] font-medium">
        {(
          [
            { id: 'ringkasan', label: 'Ringkasan' },
            { id: 'gejala', label: 'Gejala Rusak' },
            { id: 'servis', label: 'Cek & Alat' },
            { id: 'perbandingan', label: 'Perbandingan' },
            { id: 'panduan', label: 'Panduan Perbaikan' },
          ] as { id: CardTab; label: string }[]
        ).map((t) => {
          const isCardTabActive = cardTab === t.id;
          const baseClass = 'rounded-b px-3 py-2 text-[10px] font-medium cursor-pointer transition-colors';
          const activeClass = isCardTabActive ? 'bg-[#38BDF8]/20 text-[#38BDF8]' : 'text-[#94A3B8] hover:text-[#F8FAFC]';
          const padding = isMobile ? 'px-2 py-1.5' : 'pb-1.5';
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setCardTab(t.id)}
              className={`${baseClass} ${activeClass} ${padding}`}
            >
              {t.label}
              {isCardTabActive && (
                <span className="absolute left-0 right-0 bottom-0 h-0.5 bg-[#38BDF8]"/>
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-2.5 text-xs text-[#CBD5E1] leading-relaxed max-h-24 overflow-y-auto">
        {cardTab === 'ringkasan' && (
          <div className="space-y-1.5">
            <p>{component.functionText}</p>
            <p className="text-[11px] font-mono text-[#94A3B8]">
              Estimasi:{' '}
              <span className="text-[#F8FAFC]">{component.estimatedCostIdr}</span>
            </p>
          </div>
        )}
        {cardTab === 'gejala' && (
          <ul className="space-y-1">
            {component.symptoms.map((sym) => (
              <li key={sym} className="flex items-start gap-1.5">
                <span className="text-[#F59E0B]">·</span>
                <span>{sym}</span>
              </li>
            ))}
          </ul>
        )}
        {cardTab === 'servis' && (
          <div className="space-y-1.5">
            <p>
              <span className="text-[#94A3B8]">Standar:</span>{' '}
              <span className="font-mono text-[#38BDF8]">
                {component.serviceLimit}
              </span>
            </p>
            <p>
              <span className="text-[#94A3B8]">Torsi:</span>{' '}
              <span className="font-mono text-[#F8FAFC]">
                {component.torqueSpec}
              </span>
            </p>
            <p className="inline-flex items-start gap-1.5 text-[11px]">
              <Wrench className="w-3 h-3 text-[#94A3B8] shrink-0 mt-0.5" />
              <span>{component.tools.join(' · ')}</span>
            </p>
            <p className="inline-flex items-start gap-1.5 text-[11px] text-[#FDE68A]">
              <ShieldAlert className="w-3 h-3 text-[#F59E0B] shrink-0 mt-0.5" />
              <span>{component.safetyNote}</span>
            </p>
          </div>
        )}
        {cardTab === 'perbandingan' && (
          <div className="space-y-2.5 pt-2 border-t border-[#334155]">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="rounded-lg overflow-hidden bg-[#0F172A] border border-[#10B981]/50 p-3">
                <div className="flex items-center justify-between text-xs font-mono text-[#6EE7B7]">
                  <span>● KONDISI NORMAL</span>
                  <span>Acuan Optimal</span>
                </div>
                <img
                  src={getPartImage(component.id, motorCategory)}
                  alt={`Kondisi normal ${component.name}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-44 object-contain bg-[#0F172A] rounded"
                  style={{ filter: 'contrast(1.03)' }}
                />
                <p className="text-xs text-[#CBD5E1] leading-relaxed">{component.functionText}</p>
                <p className="text-[11px] font-mono text-[#6EE7B7]">Batas: {component.serviceLimit}</p>
              </div>
              <div className="rounded-lg overflow-hidden bg-[#0F172A] border border-[#EF4444]/50 p-3">
                <div className="flex items-center justify-between text-xs font-mono text-[#FCA5A5]">
                  <span>●● KONDISI BERMASALAH</span>
                  <span>Perlu Cek Fisik</span>
                </div>
                <img
                  src={getPartImage(component.id, motorCategory)}
                  alt={`Kondisi bermasalah ${component.name}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-44 object-contain bg-[#0F172A] rounded"
                  style={{ filter: 'contrast(1.12) saturate(0.75) sepia(0.25)' }}
                />
                <ul className="text-xs text-[#FCA5A5] space-y-1">
                  {component.symptoms.slice(0, 3).map((sym) => (
                    <li key={sym}>A� {sym}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
        {cardTab === 'panduan' && (
          <div className="space-y-3 pt-2 border-t border-[#334155]">
            <div className="rounded-lg overflow-hidden bg-[#0F172A] border border-[#38BDF8]/50 p-4">
              <div className="flex items-center gap-2 mb-2">
                <Wrench className="w-4 h-4 text-[#38BDF8]" />
                <span className="font-medium text-sm">PANDUAN PEMERIKSAAN KOMPONEN</span>
              </div>
              <p className="text-[10px] font-mono text-[#64748B] mb-1">
                <span className="text-[#38BDF8] font-medium">Komponen: </span>{component.name}
              </p>
              <p className="text-[10px] font-mono text-[#64748B] mb-1">
                <span className="text-[#38BDF8] font-medium">Tujuan: </span>{component.functionText}
              </p>
              <p className="text-[10px] font-mono text-[#64748B] mb-1">
                <span className="text-[#38BDF8] font-medium">Peralatan: </span>{component.tools?.join(', ') || '-'}
              </p>
              <p className="text-[10px] font-mono text-[#64748B] mb-4">
                <span className="text-[#38BDF8] font-medium">Langkah pemeriksaan: </span>
              </p>
              <ol className="list-decimal list-inside space-y-1 text-[10px] text-[#CBD5E1]">
                <li>Matikan kendaraan dan pastikan mesin cukup dingin.</li>
                <li>Ikuti prosedur pelepasan komponen sesuai manual servis.</li>
                <li>Periksa kondisi fisik dan kerusakan terlihat.</li>
                <li>Cocokkan kondisi dengan spesifikasi teknis.</li>
                <li>Catat temuan sebelum menentukan tindakan.</li>
              </ol>
              <p className="text-[10px] font-mono text-[#64748B] mb-1">
                <span className="text-[#38BDF8] font-medium">Kemungkinan tindakan: </span>
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10px] text-[#CBD5E1]">
                <div>
                  <span className="font-medium">Membersihkan:</span> Jika sesuai prosedur
                </div>
                <div>
                  <span className="font-medium">Mengganti:</span> Jika memenuhi kriteria penggantian
                </div>
              </div>
              <p className="text-[10px] font-mono text-[#64748B] mb-1">
                <span className="text-[#38BDF8] font-medium">Informasi tambahan: </span>
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10px] text-[#CBD5E1]">
                <div>
                  <span className="font-medium">Tingkat kesulitan: </span>Pemula dengan panduan
                </div>
                <div>
                  <span className="font-medium">Estimasi biaya: </span>Berdasarkan harga lokal
                </div>
              </div>
              <p className="text-[10px] font-mono text-[#64748B] mb-1">
                <span className="text-[#38BDF8] font-medium">Referensi: </span>Manual servis sesuai varian
              </p>
              <p className="text-[10px] font-mono text-[#64748B]">
                <span className="text-[#38BDF8] font-medium">Batas keselamatan: </span>
                <span className="text-red-400 font-bold">AI tidak boleh mengarang nilai torsi, celah klep, tekanan bahan bakar, tegangan kelistrikan, atau spesifikasi komponen.</span>
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 mt-3">
        <button
          type="button"
          onClick={() =>
            onAskAi(
              component.id,
              `Jelaskan penyebab umum kerusakan ${component.name}, cara mengeceknya, dan estimasi biayanya.`
            )
          }
          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#38BDF8] text-[#0F172A] hover:bg-[#7DD3FC] rounded cursor-pointer"
        >
          <MessageSquare className="w-3.5 h-3.5" />
          Tanya AI Mekanik
        </button>
        <button
          type="button"
          onClick={onOpenIsolation}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#0F172A] border border-[#334155] text-[#F8FAFC] hover:border-[#38BDF8] rounded cursor-pointer"
        >
          <Layers className="w-3.5 h-3.5" />
          Detail Part
        </button>
      </div>
    </div>
  );
}
