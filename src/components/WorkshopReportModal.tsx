import { useState } from 'react';
import { getComponentById } from '../data/motorData.ts';
import {
  AudienceMode,
  DiagnosisCandidate,
  MechanicMeasurements,
  SafetyAssessment,
} from '../types/motolens.ts';
import { LIKELIHOOD_LABEL, RIDE_RECOMMENDATION_LABEL } from '../lib/safetyEngine.ts';
import { SafetyBanner } from './SafetyBanner.tsx';
import { X, Copy, Check, Download, Printer, ShieldAlert, Info } from 'lucide-react';

interface WorkshopReportModalProps {
  open: boolean;
  onClose: () => void;
  audienceMode: AudienceMode;
  safetyAssessment: SafetyAssessment;
  mechanicMeasurements?: MechanicMeasurements;
  motorModel: string;
  odometerKm: number;
  oilAgeKm: number;
  symptoms: string[];
  sensoryFindings?: string[];
  milCode: string;
  milTitle?: string;
  candidates: DiagnosisCandidate[];
  troubleshootingNotes: string[];
}

export function WorkshopReportModal({
  open,
  onClose,
  audienceMode,
  safetyAssessment,
  mechanicMeasurements,
  motorModel,
  odometerKm,
  oilAgeKm,
  symptoms,
  sensoryFindings = [],
  milCode,
  milTitle,
  candidates,
  troubleshootingNotes,
}: WorkshopReportModalProps) {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const dateStr = new Date().toLocaleString('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const measurementEntries = mechanicMeasurements
    ? ([
        ['Aki Istirahat', mechanicMeasurements.batteryRestV, 'V'],
        ['Pengisian Kiprok', mechanicMeasurements.chargingV, 'V'],
        ['Tekanan Fuel Pump', mechanicMeasurements.fuelPressurePsi, 'PSI'],
        ['Kompresi', mechanicMeasurements.compressionPsi, 'PSI'],
        ['Koil Primer', mechanicMeasurements.coilPrimaryOhm, 'Ω'],
        ['Koil Sekunder', mechanicMeasurements.coilSecondaryKohm, 'kΩ'],
        ['Catatan Scanner', mechanicMeasurements.dtcScanner, ''],
      ] as [string, string | undefined, string][]).filter(([, val]) => Boolean(val && val.trim()))
    : [];

  const buildPlainText = () => {
    const lines = [
      '=== LAPORAN DIAGNOSA MOTOLENS AI ===',
      `Tanggal       : ${dateStr}`,
      `Mode          : ${audienceMode === 'mechanic' ? 'Mekanik' : 'Pemilik Motor'}`,
      `Status Aman   : ${safetyAssessment.level} — ${safetyAssessment.headline}`,
      `Rekomendasi   : ${RIDE_RECOMMENDATION_LABEL[safetyAssessment.ride_recommendation]}`,
      `Profil Motor  : ${motorModel}`,
      `Odometer      : ${odometerKm.toLocaleString('id-ID')} km`,
      `Usia Oli      : ${oilAgeKm.toLocaleString('id-ID')} km`,
      `Gejala        : ${symptoms.length > 0 ? symptoms.join(', ') : '-'}`,
      `Bunyi/Asap    : ${sensoryFindings.length > 0 ? sensoryFindings.join(', ') : '-'}`,
      `Kode MIL/OBD2 : ${milCode ? `${milCode}${milTitle ? ` (${milTitle})` : ''}` : 'Tidak ada'}`,
    ];

    if (measurementEntries.length > 0) {
      lines.push(
        '',
        '--- DATA UKUR MEKANIK ---',
        ...measurementEntries.map(([label, val, unit]) => `- ${label}: ${val}${unit ? ` ${unit}` : ''}`)
      );
    }

    lines.push(
      '',
      '--- KANDIDAT KOMPONEN UTAMA ---',
      ...candidates.map((c, i) => {
        const comp = getComponentById(c.componentId);
        const evFor = c.evidenceFor.length > 0 ? `\n   Pendukung : ${c.evidenceFor.join('; ')}` : '';
        const evAg = c.evidenceAgainst.length > 0 ? `\n   Penyanggah: ${c.evidenceAgainst.join('; ')}` : '';
        return `${i + 1}. ${comp?.name ?? c.componentId} [${LIKELIHOOD_LABEL[c.likelihood]}]\n   Alasan    : ${c.reason}${evFor}${evAg}\n   Cek       : ${comp?.quickCheck ?? '-'}\n   Acuan umum: ${comp?.serviceLimit ?? '-'}\n   Estimasi  : ${comp?.estimatedCostIdr ?? '-'}`;
      })
    );

    if (troubleshootingNotes.length > 0) {
      lines.push('', '--- CATATAN PENGECEKAN ---', ...troubleshootingNotes.map((n) => `- ${n}`));
    }

    lines.push(
      '',
      'CATATAN VERIFIKASI:',
      'Seluruh angka torsi, celah, tekanan, dan tegangan adalah acuan umum bengkel — wajib dikonfirmasi dengan buku manual servis sesuai tahun dan varian motor.'
    );
    return lines.join('\n');
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(buildPlainText());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleDownload = () => {
    const blob = new Blob([buildPlainText()], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `motolens-laporan-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Ringkasan Diagnosa untuk Bengkel"
    >
      <div className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-lg bg-[#1E293B] border border-[#334155] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#334155] shrink-0">
          <div>
            <h2 className="font-display text-base font-bold text-[#F8FAFC]">
              Ringkasan Diagnosa untuk Bengkel
            </h2>
            <p className="text-[11px] font-mono text-[#94A3B8]">
              {dateStr} · Mode {audienceMode === 'mechanic' ? 'Mekanik' : 'Pemilik'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup laporan"
            className="p-1.5 text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4 space-y-4 text-sm">
          <SafetyBanner safety={safetyAssessment} />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pb-3 border-b border-[#334155]">
            <div>
              <p className="text-[#94A3B8]">Profil Motor</p>
              <p className="font-semibold text-[#F8FAFC] mt-0.5">{motorModel}</p>
            </div>
            <div>
              <p className="text-[#94A3B8]">Odometer</p>
              <p className="font-mono text-[#F8FAFC] mt-0.5 tabular-nums">
                {odometerKm.toLocaleString('id-ID')} km
              </p>
            </div>
            <div>
              <p className="text-[#94A3B8]">Usia Oli</p>
              <p className={`font-mono mt-0.5 tabular-nums ${oilAgeKm >= 3000 ? 'text-[#FCA5A5]' : 'text-[#6EE7B7]'}`}>
                {oilAgeKm.toLocaleString('id-ID')} km
              </p>
            </div>
          </div>

          <div className="space-y-1 text-xs">
            <p className="text-[#94A3B8]">
              Gejala: <span className="text-[#F8FAFC]">{symptoms.join(', ') || '-'}</span>
            </p>
            {sensoryFindings.length > 0 && (
              <p className="text-[#94A3B8]">
                Bunyi/Asap/Busi: <span className="text-[#F8FAFC]">{sensoryFindings.join(', ')}</span>
              </p>
            )}
            <p className="text-[#94A3B8]">
              Kode MIL / OBD2:{' '}
              <span className="font-mono text-[#F59E0B]">
                {milCode ? `${milCode}${milTitle ? ` — ${milTitle}` : ''}` : 'Tidak ada'}
              </span>
            </p>
          </div>

          {measurementEntries.length > 0 && (
            <div className="p-3 rounded-md bg-[#0F172A] border border-[#334155] space-y-1.5 text-xs">
              <p className="font-semibold text-[#38BDF8]">Data Ukur Mekanik</p>
              <div className="grid grid-cols-2 gap-1.5 text-[11px] font-mono">
                {measurementEntries.map(([label, val, unit]) => (
                  <p key={label} className="text-[#94A3B8]">
                    {label}:{' '}
                    <span className="text-[#F8FAFC]">
                      {val}
                      {unit ? ` ${unit}` : ''}
                    </span>
                  </p>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold text-[#94A3B8]">
              Prioritas Pemeriksaan Komponen
            </h3>
            {candidates.length === 0 ? (
              <p className="text-xs text-[#94A3B8]">Belum ada kandidat komponen terdeteksi.</p>
            ) : (
              candidates.map((c, idx) => {
                const comp = getComponentById(c.componentId);
                if (!comp) return null;
                return (
                  <div
                    key={c.componentId}
                    className="p-3 rounded-md bg-[#0F172A] border border-[#334155] space-y-1 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#F8FAFC]">
                        {idx + 1}. {comp.name}
                      </span>
                      <span
                        className={`font-mono text-[11px] ${
                          c.likelihood === 'STRONG'
                            ? 'text-[#FCA5A5]'
                            : c.likelihood === 'MEDIUM'
                            ? 'text-[#FCD34D]'
                            : 'text-[#7DD3FC]'
                        }`}
                      >
                        {LIKELIHOOD_LABEL[c.likelihood]}
                      </span>
                    </div>
                    <p className="text-[#CBD5E1]">{c.reason}</p>
                    {c.evidenceFor.length > 0 && (
                      <p className="text-[11px] text-[#FCA5A5]/90">
                        + Pendukung: {c.evidenceFor.join('; ')}
                      </p>
                    )}
                    {c.evidenceAgainst.length > 0 && (
                      <p className="text-[11px] text-[#6EE7B7]/90">
                        − Penyanggah: {c.evidenceAgainst.join('; ')}
                      </p>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 pt-1 text-[11px] text-[#94A3B8]">
                      <span>Acuan umum: <span className="font-mono text-[#38BDF8]">{comp.serviceLimit}</span></span>
                      <span>Estimasi: <span className="font-mono text-[#F8FAFC]">{comp.estimatedCostIdr}</span></span>
                    </div>
                    <p className="text-[11px] text-[#FDE68A] inline-flex items-start gap-1.5 pt-1">
                      <ShieldAlert className="w-3 h-3 shrink-0 mt-0.5 text-[#F59E0B]" />
                      <span>{comp.safetyNote}</span>
                    </p>
                  </div>
                );
              })
            )}
          </div>

          <p className="text-[11px] text-[#94A3B8] inline-flex items-start gap-1.5 pt-2 border-t border-[#334155]">
            <Info className="w-3.5 h-3.5 text-[#38BDF8] shrink-0 mt-0.5" />
            <span>
              Semua nilai torsi, celah, tekanan, dan tegangan adalah acuan umum — wajib dikonfirmasi dengan buku manual servis sesuai tahun dan varian motor.
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 px-5 py-3 border-t border-[#334155] bg-[#0F172A] shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#1E293B] border border-[#334155] text-[#F8FAFC] hover:border-[#38BDF8] rounded cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-[#34D399]" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Tersalin' : 'Salin Teks'}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#1E293B] border border-[#334155] text-[#F8FAFC] hover:border-[#38BDF8] rounded cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Unduh .txt
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-[#38BDF8] text-[#0F172A] hover:bg-[#7DD3FC] rounded cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Cetak
          </button>
        </div>
      </div>
    </div>
  );
}
