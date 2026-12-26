import { useState } from 'react';
import { MOTORCYCLE_COMPONENTS, MOTOR_PROFILES } from '../data/motorData.ts';
import { getMotorModelById } from '../data/motorModels.ts';
import type {
  DiagnosisCandidate,
  MotorCategory,
  SafetyAssessment,
  SavedSession,
  VehicleMeta,
} from '../types/motolens.ts';
import { SafetyBanner } from './SafetyBanner.tsx';
import {
  ArrowRight,
  Search,
  Wrench,
  History,
  BookOpen,
  PlayCircle,
  Gauge,
  CheckCircle2,
  ClipboardCheck,
} from 'lucide-react';

interface DashboardViewProps {
  motorCategory: MotorCategory;
  selectedModelId?: string | null;
  selectedModelName: string;
  vehicleMeta: VehicleMeta;
  odometerKm: number;
  oilAgeKm: number;
  safetyAssessment: SafetyAssessment;
  candidates: DiagnosisCandidate[];
  savedSessions: SavedSession[];
  onStartNewDiagnosis: () => void;
  onResumeWorkspace: () => void;
  onOpenMilReference: () => void;
  onOpenChecklist: () => void;
  onSelectQuickComponent: (componentId: string) => void;
}

interface MaintenanceItem {
  id: string;
  label: string;
  currentKm: number;
  intervalKm: number;
  hint: string;
}

export function DashboardView({
  motorCategory,
  selectedModelId,
  selectedModelName,
  vehicleMeta,
  odometerKm,
  oilAgeKm,
  safetyAssessment,
  candidates,
  savedSessions,
  onStartNewDiagnosis,
  onResumeWorkspace,
  onOpenMilReference,
  onOpenChecklist,
  onSelectQuickComponent,
}: DashboardViewProps) {
  const [query, setQuery] = useState('');
  const profile = MOTOR_PROFILES.find((p) => p.id === motorCategory)!;
  const activeModel = getMotorModelById(selectedModelId);

  const maintenanceItems: MaintenanceItem[] = [
    {
      id: 'oil',
      label: 'Oli Mesin',
      currentKm: oilAgeKm,
      intervalKm: 3000,
      hint: 'Acuan umum ganti tiap 2.500–3.000 km',
    },
    {
      id: 'air_filter',
      label: 'Filter Udara',
      currentKm: odometerKm % 16000,
      intervalKm: 12000,
      hint: 'Cek/ganti berkala tiap 12.000–16.000 km',
    },
    {
      id: 'spark_plug',
      label: 'Busi Pengapian',
      currentKm: odometerKm % 12000,
      intervalKm: 8000,
      hint: 'Inspeksi celah & warna tiap 8.000 km',
    },
    ...(motorCategory === 'matic_injeksi'
      ? [
          {
            id: 'cvt',
            label: 'Servis CVT & V-Belt',
            currentKm: odometerKm % 24000,
            intervalKm: 20000,
            hint: 'Bersihkan CVT tiap 8.000 km; cek aus V-belt ±20.000–24.000 km',
          },
        ]
      : []),
    ...(motorCategory === 'matic_injeksi' || motorCategory === 'sport_injeksi'
      ? [
          {
            id: 'coolant',
            label: 'Cairan Radiator (Coolant)',
            currentKm: odometerKm % 24000,
            intervalKm: 20000,
            hint: 'Pantau level reservoir rutin; kuras acuan umum ±20.000–24.000 km',
          },
        ]
      : []),
  ];

  const matchingComponents = MOTORCYCLE_COMPONENTS.filter((comp) => {
    if (!comp.applicableTo.includes(motorCategory)) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      comp.name.toLowerCase().includes(q) ||
      comp.systemLabel.toLowerCase().includes(q) ||
      comp.symptoms.some((s) => s.toLowerCase().includes(q))
    );
  }).slice(0, 6);

  return (
    <div className="h-full overflow-y-auto px-4 sm:px-6 py-6 bg-[#0F172A]">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Hero Header */}
        <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[#334155]">
          <div className="space-y-1.5 max-w-2xl">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F8FAFC] tracking-tight">
              Pusat Pemeriksaan Sepeda Motor
            </h1>
            <p className="text-sm text-[#94A3B8] leading-relaxed">
              Mulai diagnosa bertahap dari identifikasi motor, keluhan atau suara/asap, wawancara lanjutan AI, hingga panduan pemeriksaan berbasis acuan servis yang aman.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onStartNewDiagnosis}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-[#38BDF8] text-[#0F172A] hover:bg-[#7DD3FC] rounded-md transition-colors cursor-pointer"
            >
              <PlayCircle className="w-4 h-4" />
              Mulai Diagnosa Baru
            </button>
            <button
              type="button"
              onClick={onResumeWorkspace}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium bg-[#1E293B] border border-[#334155] text-[#F8FAFC] hover:border-[#38BDF8] rounded-md transition-colors cursor-pointer"
            >
              Lanjutkan Sesi Aktif <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>

        {/* Active Vehicle & Safety Row */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 p-4 sm:p-5 rounded-lg bg-[#1E293B]/65 border border-[#334155] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5">
                <p className="text-[11px] font-mono text-[#94A3B8]">
                  Kendaraan Terakhir Digunakan
                </p>
                <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
                  {selectedModelName || profile.name}
                </h2>
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[#CBD5E1]">
                {vehicleMeta.confirmed ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981]" /> Varian dikonfirmasi
                  </>
                ) : (
                  <span className="text-[#FCD34D]">Perlu konfirmasi varian</span>
                )}
              </span>
            </div>

            {activeModel && (
              <div className="p-2.5 rounded-md bg-[#0F172A]/85 border border-[#38BDF8]/30 text-[11px] grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div>
                  <span className="text-[#94A3B8]">Kode Mesin:</span>{' '}
                  <span className="font-mono text-[#7DD3FC]">{activeModel.engineCode}</span>
                </div>
                <div>
                  <span className="text-[#94A3B8]">Celah Klep:</span>{' '}
                  <span className="font-mono text-[#F8FAFC]">{activeModel.valveClearance}</span>
                </div>
                <div>
                  <span className="text-[#94A3B8]">Oli & Busi:</span>{' '}
                  <span className="font-mono text-[#F8FAFC]">
                    {activeModel.oilCapacity} · {activeModel.sparkPlugSpec}
                  </span>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-[#334155]/70 text-xs">
              <div>
                <span className="text-[#94A3B8] block text-[11px]">Sistem BBM</span>
                <span className="font-medium text-[#F8FAFC]">{profile.fuelSystem}</span>
              </div>
              <div>
                <span className="text-[#94A3B8] block text-[11px]">Transmisi</span>
                <span className="font-medium text-[#F8FAFC]">{profile.transmission}</span>
              </div>
              <div>
                <span className="text-[#94A3B8] block text-[11px]">Odometer</span>
                <span className="font-mono text-[#F8FAFC] tabular-nums">
                  {odometerKm.toLocaleString('id-ID')} km
                </span>
              </div>
              <div>
                <span className="text-[#94A3B8] block text-[11px]">Tahun / Varian</span>
                <span className="font-mono text-[#F8FAFC]">
                  {[vehicleMeta.year, vehicleMeta.variant].filter(Boolean).join(' · ') || 'Umum'}
                </span>
              </div>
            </div>

            <SafetyBanner
              safety={safetyAssessment}
              compact={safetyAssessment.level === 'NORMAL' || safetyAssessment.level === 'CAUTION'}
            />
          </div>

          <div className="p-4 sm:p-5 rounded-lg bg-[#1E293B]/65 border border-[#334155] flex flex-col justify-between gap-3">
            <div className="space-y-1.5">
              <p className="text-[11px] font-mono text-[#94A3B8]">Akses Cepat</p>
              <h3 className="font-display text-base font-bold text-[#F8FAFC]">
                Hasil & Panduan Aktif
              </h3>
              <p className="text-xs text-[#94A3B8]">
                {candidates.length > 0
                  ? `${candidates.length} komponen kandidat sedang ditandai pada sesi aktif.`
                  : 'Belum ada kandidat komponen pada sesi saat ini.'}
              </p>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={onOpenChecklist}
                className="w-full inline-flex items-center justify-between px-3 py-2 text-xs font-medium bg-[#0F172A] border border-[#334155] text-[#F8FAFC] hover:border-[#38BDF8] rounded cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <ClipboardCheck className="w-3.5 h-3.5 text-[#38BDF8]" />
                  9 Blok Hasil & Checklist
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-[#94A3B8]" />
              </button>
              <button
                type="button"
                onClick={onOpenMilReference}
                className="w-full inline-flex items-center justify-between px-3 py-2 text-xs font-medium bg-[#0F172A] border border-[#334155] text-[#F8FAFC] hover:border-[#38BDF8] rounded cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <BookOpen className="w-3.5 h-3.5 text-[#38BDF8]" />
                  Ensiklopedia Kode MIL/OBD2
                </span>
                <ArrowRight className="w-3.5 h-3.5 text-[#94A3B8]" />
              </button>
            </div>
          </div>
        </section>

        {/* Maintenance Schedule & Quick Encyclopedia Search */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Status Jadwal Perawatan */}
          <div className="p-4 sm:p-5 rounded-lg bg-[#1E293B]/65 border border-[#334155] space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#F8FAFC] inline-flex items-center gap-2">
                <Gauge className="w-4 h-4 text-[#38BDF8]" />
                Status Jadwal Perawatan (Acuan Umum)
              </h2>
            </div>

            <div className="space-y-3">
              {maintenanceItems.map((item) => {
                const ratio = Math.min(1, item.currentKm / item.intervalKm);
                const overdue = item.currentKm >= item.intervalKm;
                const near = !overdue && ratio >= 0.8;
                return (
                  <div key={item.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#F8FAFC]">{item.label}</span>
                      <span
                        className={`font-mono text-[11px] tabular-nums ${
                          overdue ? 'text-[#FCA5A5]' : near ? 'text-[#FCD34D]' : 'text-[#94A3B8]'
                        }`}
                      >
                        {item.currentKm.toLocaleString('id-ID')} / {item.intervalKm.toLocaleString('id-ID')} km
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#0F172A] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          overdue ? 'bg-[#EF4444]' : near ? 'bg-[#F59E0B]' : 'bg-[#10B981]'
                        }`}
                        style={{ width: `${Math.max(4, Math.round(ratio * 100))}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-[#94A3B8]">{item.hint}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Pencarian Cepat Ensiklopedia Komponen */}
          <div className="p-4 sm:p-5 rounded-lg bg-[#1E293B]/65 border border-[#334155] space-y-3.5">
            <h2 className="font-display text-base font-bold text-[#F8FAFC] inline-flex items-center gap-2">
              <Wrench className="w-4 h-4 text-[#38BDF8]" />
              Pencarian Cepat Komponen
            </h2>

            <div className="relative">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari injektor, busi, CVT, aki, radiator..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-[#0F172A] border border-[#334155] rounded-md text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:border-[#38BDF8]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {matchingComponents.map((comp) => (
                <button
                  key={comp.id}
                  type="button"
                  onClick={() => onSelectQuickComponent(comp.id)}
                  className="text-left p-2.5 rounded-md bg-[#0F172A]/80 border border-[#334155] hover:border-[#38BDF8] transition-colors cursor-pointer space-y-0.5"
                >
                  <p className="text-xs font-semibold text-[#F8FAFC] truncate">
                    {comp.shortName}
                  </p>
                  <p className="text-[11px] text-[#94A3B8] truncate">
                    {comp.systemLabel}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Recent Diagnosis History */}
        <section className="p-4 sm:p-5 rounded-lg bg-[#1E293B]/65 border border-[#334155] space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[#F8FAFC] inline-flex items-center gap-2">
              <History className="w-4 h-4 text-[#38BDF8]" />
              Riwayat Diagnosa Terakhir
            </h2>
            <span className="text-[11px] font-mono text-[#94A3B8]">
              {savedSessions.length} sesi tersimpan lokal
            </span>
          </div>

          {savedSessions.length === 0 ? (
            <p className="text-xs text-[#94A3B8]">
              Belum ada riwayat pemeriksaan. Jalankan diagnosa pertama Anda untuk menyimpannya otomatis.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              {savedSessions.slice(0, 6).map((s) => (
                <div
                  key={s.id}
                  className="p-3 rounded-md bg-[#0F172A]/80 border border-[#334155] space-y-1 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#F8FAFC] truncate">
                      {s.motorName}
                    </span>
                    <span className="font-mono text-[10px] text-[#94A3B8] shrink-0">
                      {s.date}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#38BDF8] truncate">
                    Prioritas: {s.topComponent}
                  </p>
                  <p className="text-[11px] text-[#94A3B8] truncate">
                    {s.symptoms.join(', ') || (s.milCode ? `MIL ${s.milCode}` : 'Cek umum')}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
