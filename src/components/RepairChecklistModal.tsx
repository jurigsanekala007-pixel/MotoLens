import { useEffect, useState } from 'react';
import { getComponentById } from '../data/motorData.ts';
import { getPartImage } from '../data/visualAssets.ts';
import type {
  DiagnosisCandidate,
  MotorCategory,
  SafetyAssessment,
} from '../types/motolens.ts';
import { LIKELIHOOD_LABEL } from '../lib/safetyEngine.ts';
import { SafetyBanner } from './SafetyBanner.tsx';
import {
  X,
  CheckSquare,
  Square,
  Clock,
  Wrench,
  Info,
  FileText,
  MessageSquare,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';

interface RepairChecklistModalProps {
  open: boolean;
  onClose: () => void;
  motorCategory: MotorCategory;
  motorModel: string;
  symptoms: string[];
  sensoryFindings: string[];
  occurrenceConditions: string[];
  safetyAssessment: SafetyAssessment;
  candidates: DiagnosisCandidate[];
  initialComponentId?: string | null;
  onAskAiFollowup: (prompt: string) => void;
  onOpenReport: () => void;
}

const CHECKLIST_KEY = 'motolens_repair_checklist_v1';

function getDifficultyMeta(compId: string, safety: SafetyAssessment): {
  difficulty: 'Pemula' | 'Menengah' | 'Profesional';
  duration: string;
} {
  if (safety.level === 'CRITICAL') {
    return { difficulty: 'Profesional', duration: 'Serahkan ke bengkel' };
  }
  const map: Record<string, { difficulty: 'Pemula' | 'Menengah' | 'Profesional'; duration: string }> = {
    air_filter: { difficulty: 'Pemula', duration: '10–20 menit' },
    spark_plug: { difficulty: 'Pemula', duration: '15–25 menit' },
    engine_oil: { difficulty: 'Pemula', duration: '15–25 menit' },
    battery_ecu: { difficulty: 'Pemula', duration: '10–20 menit' },
    throttle_body: { difficulty: 'Menengah', duration: '30–45 menit' },
    ignition_coil: { difficulty: 'Menengah', duration: '20–35 menit' },
    cvt_unit: { difficulty: 'Menengah', duration: '40–60 menit' },
    radiator_coolant: { difficulty: 'Menengah', duration: '30–45 menit' },
    fuel_injector_assy: { difficulty: 'Menengah', duration: '35–50 menit' },
    fuel_pump_module: { difficulty: 'Profesional', duration: '45–60 menit' },
    o2_sensor: { difficulty: 'Menengah', duration: '25–40 menit' },
    crank_piston: { difficulty: 'Profesional', duration: '2–5 jam (bengkel)' },
  };
  return map[compId] ?? { difficulty: 'Menengah', duration: '30–45 menit' };
}

export function RepairChecklistModal({
  open,
  onClose,
  motorCategory,
  motorModel,
  symptoms,
  sensoryFindings,
  occurrenceConditions,
  safetyAssessment,
  candidates,
  initialComponentId,
  onAskAiFollowup,
  onOpenReport,
}: RepairChecklistModalProps) {
  const [selectedId, setSelectedId] = useState<string>(
    initialComponentId || candidates[0]?.componentId || 'spark_plug'
  );
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem(CHECKLIST_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    if (open) {
      setSelectedId(initialComponentId || candidates[0]?.componentId || 'spark_plug');
    }
  }, [open, initialComponentId, candidates]);

  useEffect(() => {
    try {
      localStorage.setItem(CHECKLIST_KEY, JSON.stringify(checkedMap));
    } catch {
      // Ignore storage quota errors
    }
  }, [checkedMap]);

  if (!open) return null;

  const activeComp = getComponentById(selectedId) ?? getComponentById(candidates[0]?.componentId);
  const activeCand = candidates.find((c) => c.componentId === activeComp?.id);
  const diffMeta = activeComp ? getDifficultyMeta(activeComp.id, safetyAssessment) : null;

  const inspectionSteps = activeComp
    ? [
        `Matikan mesin dan pastikan area sekitar ${activeComp.shortName.toLowerCase()} aman serta cukup dingin.`,
        `Siapkan alat yang sesuai: ${activeComp.tools.join(', ')}.`,
        activeComp.quickCheck,
        `Bandingkan temuan dengan acuan umum (${activeComp.serviceLimit}) dan manual servis varian motor.`,
        activeComp.disassemblyStep,
        'Catat hasil pemeriksaan sebelum memutuskan membersihkan atau mengganti komponen.',
      ]
    : [];

  const doneCount = activeComp
    ? inspectionSteps.filter((_, i) => Boolean(checkedMap[`${activeComp.id}_${i}`])).length
    : 0;

  const toggleStep = (idx: number) => {
    if (!activeComp) return;
    const key = `${activeComp.id}_${idx}`;
    setCheckedMap((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const resetCurrentChecklist = () => {
    if (!activeComp) return;
    setCheckedMap((prev) => {
      const next = { ...prev };
      inspectionSteps.forEach((_, i) => {
        delete next[`${activeComp.id}_${i}`];
      });
      return next;
    });
  };

  const priceDateLabel = new Date().toLocaleDateString('id-ID', {
    month: 'long',
    year: 'numeric',
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="9 Blok Hasil Diagnosa dan Checklist Perbaikan"
    >
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-lg bg-[#1E293B] border border-[#334155] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#334155] shrink-0">
          <div>
            <h2 className="font-display text-base font-bold text-[#F8FAFC]">
              Hasil Diagnosa Terstandar & Checklist Perbaikan
            </h2>
            <p className="text-[11px] font-mono text-[#94A3B8]">
              {motorModel} · 9 Blok Pemeriksaan
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panduan perbaikan"
            className="p-1.5 text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable 9-Block Body */}
        <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4 space-y-4 text-xs">
          {/* Block 1: Ringkasan Keluhan */}
          <section className="p-3 rounded-md bg-[#0F172A] border border-[#334155] space-y-1">
            <p className="font-mono text-[10px] text-[#38BDF8]">1. RINGKASAN KELUHAN</p>
            <p className="text-[#F8FAFC]">
              Gejala: {symptoms.length > 0 ? symptoms.join(', ') : 'Pemeriksaan umum'}
            </p>
            {sensoryFindings.length > 0 && (
              <p className="text-[#CBD5E1]">Bunyi / Asap / Busi: {sensoryFindings.join(', ')}</p>
            )}
            {occurrenceConditions.length > 0 && (
              <p className="text-[#94A3B8]">Kondisi kejadian: {occurrenceConditions.join(', ')}</p>
            )}
          </section>

          {/* Block 2: Status Keselamatan */}
          <section className="space-y-1.5">
            <p className="font-mono text-[10px] text-[#38BDF8]">2. STATUS KESELAMATAN</p>
            <SafetyBanner safety={safetyAssessment} />
          </section>

          {/* Block 3: Kemungkinan Penyebab */}
          <section className="space-y-2">
            <p className="font-mono text-[10px] text-[#38BDF8]">3. KEMUNGKINAN PENYEBAB</p>
            <div className="flex flex-wrap gap-1.5">
              {candidates.map((c) => {
                const comp = getComponentById(c.componentId);
                if (!comp) return null;
                const active = activeComp?.id === comp.id;
                return (
                  <button
                    key={c.componentId}
                    type="button"
                    onClick={() => setSelectedId(c.componentId)}
                    className={`px-2.5 py-1.5 rounded border text-[11px] cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#F8FAFC] font-semibold'
                        : 'bg-[#0F172A] border-[#334155] text-[#CBD5E1] hover:border-[#64748B]'
                    }`}
                  >
                    {comp.shortName}{' '}
                    <span className="font-mono text-[10px] text-[#94A3B8]">
                      ({LIKELIHOOD_LABEL[c.likelihood]})
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {activeComp && (
            <>
              {/* Block 4: Bukti dan Alasan */}
              <section className="p-3 rounded-md bg-[#0F172A] border border-[#334155] space-y-1.5">
                <p className="font-mono text-[10px] text-[#38BDF8]">4. BUKTI & ALASAN</p>
                <p className="text-[#F8FAFC] leading-relaxed">
                  {activeCand?.reason ?? activeComp.summary}
                </p>
                {activeCand?.evidenceFor && activeCand.evidenceFor.length > 0 && (
                  <p className="text-[11px] text-[#FCA5A5]/90">
                    + Pendukung: {activeCand.evidenceFor.join(' · ')}
                  </p>
                )}
                {activeCand?.evidenceAgainst && activeCand.evidenceAgainst.length > 0 && (
                  <p className="text-[11px] text-[#6EE7B7]/90">
                    − Penyanggah: {activeCand.evidenceAgainst.join(' · ')}
                  </p>
                )}
              </section>

              {/* Block 5: Visual Komponen */}
              <section className="p-3 rounded-md bg-[#0F172A] border border-[#334155] flex flex-col sm:flex-row items-start gap-3">
                <img
                  src={getPartImage(activeComp.id, motorCategory)}
                  alt={activeComp.name}
                  referrerPolicy="no-referrer"
                  className="w-full sm:w-36 h-28 object-cover rounded border border-[#334155] shrink-0"
                />
                <div className="space-y-1">
                  <p className="font-mono text-[10px] text-[#38BDF8]">
                    5. VISUAL KOMPONEN · ILUSTRASI KONSEPTUAL
                  </p>
                  <p className="font-semibold text-sm text-[#F8FAFC]">{activeComp.name}</p>
                  <p className="text-[#CBD5E1] leading-relaxed">{activeComp.functionText}</p>
                  <p className="text-[10px] text-[#94A3B8]">
                    Gambar bersifat ilustrasi edukasi, bukan foto katalog resmi untuk varian motor tertentu.
                  </p>
                </div>
              </section>

              {/* Block 6: Checklist Pemeriksaan Interaktif */}
              <section className="p-3.5 rounded-md bg-[#0F172A] border border-[#334155] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-mono text-[10px] text-[#38BDF8]">
                    6. PEMERIKSAAN INTERAKTIF ({doneCount}/{inspectionSteps.length})
                  </p>
                  {doneCount > 0 && (
                    <button
                      type="button"
                      onClick={resetCurrentChecklist}
                      className="inline-flex items-center gap-1 text-[11px] text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" /> Reset
                    </button>
                  )}
                </div>

                <div className="h-1.5 rounded-full bg-[#1E293B] overflow-hidden">
                  <div
                    className="h-full bg-[#10B981] transition-all"
                    style={{ width: `${Math.round((doneCount / inspectionSteps.length) * 100)}%` }}
                  />
                </div>

                <div className="space-y-1.5">
                  {inspectionSteps.map((step, idx) => {
                    const checked = Boolean(checkedMap[`${activeComp.id}_${idx}`]);
                    return (
                      <button
                        key={step}
                        type="button"
                        onClick={() => toggleStep(idx)}
                        className={`w-full text-left flex items-start gap-2.5 p-2 rounded border transition-colors cursor-pointer ${
                          checked
                            ? 'bg-[#10B981]/10 border-[#10B981]/40 text-[#94A3B8] line-through'
                            : 'bg-[#1E293B]/60 border-[#334155] text-[#F8FAFC] hover:border-[#38BDF8]'
                        }`}
                      >
                        {checked ? (
                          <CheckSquare className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
                        ) : (
                          <Square className="w-4 h-4 text-[#64748B] shrink-0 mt-0.5" />
                        )}
                        <span className="leading-snug">{step}</span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Block 7: Rekomendasi Perbaikan */}
              <section className="p-3.5 rounded-md bg-[#0F172A] border border-[#334155] space-y-2">
                <p className="font-mono text-[10px] text-[#38BDF8]">7. REKOMENDASI PERBAIKAN</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                  <div className="p-2 rounded bg-[#1E293B]/70 border border-[#334155]">
                    <span className="text-[#94A3B8] block">Tingkat Kesulitan</span>
                    <span className="font-mono font-semibold text-[#F8FAFC] inline-flex items-center gap-1 mt-0.5">
                      <Wrench className="w-3 h-3 text-[#38BDF8]" /> {diffMeta?.difficulty}
                    </span>
                  </div>
                  <div className="p-2 rounded bg-[#1E293B]/70 border border-[#334155]">
                    <span className="text-[#94A3B8] block">Estimasi Waktu</span>
                    <span className="font-mono font-semibold text-[#F8FAFC] inline-flex items-center gap-1 mt-0.5">
                      <Clock className="w-3 h-3 text-[#38BDF8]" /> {diffMeta?.duration}
                    </span>
                  </div>
                  <div className="p-2 rounded bg-[#1E293B]/70 border border-[#334155]">
                    <span className="text-[#94A3B8] block">Estimasi Biaya (Indonesia)</span>
                    <span className="font-mono font-semibold text-[#F8FAFC] block mt-0.5">
                      {activeComp.estimatedCostIdr}
                    </span>
                    <span className="text-[10px] text-[#64748B]">Acuan {priceDateLabel}</span>
                  </div>
                </div>
                <p className="text-[11px] text-[#FDE68A] inline-flex items-start gap-1.5 pt-1">
                  <ShieldAlert className="w-3.5 h-3.5 text-[#F59E0B] shrink-0 mt-0.5" />
                  <span>{activeComp.safetyNote}</span>
                </p>
              </section>

              {/* Block 8: Referensi Teknis */}
              <section className="p-3 rounded-md bg-[#0F172A] border border-[#334155] space-y-1 text-[11px]">
                <p className="font-mono text-[10px] text-[#38BDF8]">8. REFERENSI TEKNIS</p>
                <p className="text-[#CBD5E1]">
                  Batas servis (acuan umum):{' '}
                  <span className="font-mono text-[#38BDF8]">{activeComp.serviceLimit}</span>
                </p>
                <p className="text-[#CBD5E1]">
                  Torsi (acuan umum): <span className="font-mono">{activeComp.torqueSpec}</span>
                </p>
                <p className="text-[10px] text-[#94A3B8] inline-flex items-start gap-1 pt-0.5">
                  <Info className="w-3 h-3 text-[#38BDF8] shrink-0 mt-0.5" />
                  <span>
                    Wajib cocokkan angka teknis dan harga akhir dengan buku manual servis resmi serta bengkel setempat sesuai tahun dan varian motor.
                  </span>
                </p>
              </section>
            </>
          )}
        </div>

        {/* Block 9: Tombol Diagnosis Lanjutan */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 border-t border-[#334155] bg-[#0F172A] shrink-0">
          <span className="font-mono text-[10px] text-[#94A3B8]">
            9. TINDAK LANJUT
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenReport}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#1E293B] border border-[#334155] text-[#F8FAFC] hover:border-[#38BDF8] rounded cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" /> Laporan Bengkel
            </button>
            <button
              type="button"
              onClick={() => {
                if (activeComp) {
                  onAskAiFollowup(
                    `Saya sudah melihat checklist untuk ${activeComp.name}. Jika setelah dicek gejala masih muncul, langkah diagnosis lanjutan apa yang harus dilakukan?`
                  );
                }
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-[#38BDF8] text-[#0F172A] hover:bg-[#7DD3FC] rounded cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5" /> Diagnosis Lanjutan AI
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
