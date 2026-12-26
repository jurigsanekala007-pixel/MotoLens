import { useMemo, useState } from 'react';
import {
  VEHICLE_FAMILIES,
  getVehicleFamilyById,
} from '../data/vehicleFamilies.ts';
import {
  INTERNAL_KNOWLEDGE_BASE,
  SOURCE_PRIORITY_TIERS,
  retrieveKnowledgeChunks,
} from '../data/knowledgeBase.ts';
import { getComponentById } from '../data/motorData.ts';
import type {
  DiagnosisFeedbackRecord,
  DiagnosisRunRecord,
  FeedbackRating,
  KnowledgeDocument,
  SourceProvenance,
  VehicleFamilyId,
} from '../types/motolens.ts';
import {
  Database,
  Globe,
  History,
  CheckCircle2,
  Search,
  ExternalLink,
  Trash2,
  Loader2,
  Plus,
  MessageSquarePlus,
  ShieldAlert,
  Info,
  Layers,
} from 'lucide-react';

type HubTab = 'families' | 'rag' | 'runs';

const CANDIDATE_STORAGE_KEY = 'motolens_external_candidates_v1';

interface KnowledgeHubViewProps {
  activeFamilyId: VehicleFamilyId;
  activeModelName: string;
  onSelectFamily: (familyId: VehicleFamilyId) => void;
  runs: DiagnosisRunRecord[];
  feedbacks: DiagnosisFeedbackRecord[];
  cloudSignedIn: boolean;
  onRecordRun: () => Promise<void> | void;
  onSubmitFeedback: (payload: {
    runId: string;
    sessionId: string;
    rating: FeedbackRating;
    actualCause: string;
    note: string;
  }) => Promise<void> | void;
}

const RATING_LABELS: Record<FeedbackRating, string> = {
  helpful: 'Membantu / Tepat',
  partial: 'Sebagian Tepat',
  wrong: 'Kurang Tepat',
};

const DOC_TYPE_LABELS: Record<KnowledgeDocument['docType'], string> = {
  acuan_internal: 'Acuan Internal',
  prosedur_cek: 'Prosedur Cek',
  batas_servis: 'Batas Servis',
  keselamatan: 'Keselamatan',
};

export function KnowledgeHubView({
  activeFamilyId,
  activeModelName,
  onSelectFamily,
  runs,
  feedbacks,
  cloudSignedIn,
  onRecordRun,
  onSubmitFeedback,
}: KnowledgeHubViewProps) {
  const [tab, setTab] = useState<HubTab>('families');
  const [ragQuery, setRagQuery] = useState('');
  const [webQuery, setWebQuery] = useState('');
  const [webLoading, setWebLoading] = useState(false);
  const [webError, setWebError] = useState<string | null>(null);
  const [webSummary, setWebSummary] = useState<{
    query: string;
    summary: string;
    retrievedAt: string;
    candidates: SourceProvenance[];
    disclaimer: string;
    cached?: boolean;
  } | null>(null);

  const [savedCandidates, setSavedCandidates] = useState<SourceProvenance[]>(() => {
    try {
      const raw = localStorage.getItem(CANDIDATE_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as SourceProvenance[]) : [];
    } catch {
      return [];
    }
  });

  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [reviewDraft, setReviewDraft] = useState('');

  // Feedback form states
  const [selectedRunId, setSelectedRunId] = useState<string>('');
  const [fbRating, setFbRating] = useState<FeedbackRating>('helpful');
  const [fbActualCause, setFbActualCause] = useState('');
  const [fbNote, setFbNote] = useState('');
  const [fbSavedNote, setFbSavedNote] = useState<string | null>(null);
  const [recordingRun, setRecordingRun] = useState(false);

  const activeFamily = getVehicleFamilyById(activeFamilyId);

  const filteredInternalDocs = useMemo(() => {
    if (!ragQuery.trim()) {
      return INTERNAL_KNOWLEDGE_BASE.filter((d) =>
        d.applicableFamilies.includes(activeFamilyId)
      );
    }
    return retrieveKnowledgeChunks({
      familyId: activeFamilyId,
      query: ragQuery,
      limit: 8,
    });
  }, [activeFamilyId, ragQuery]);

  const persistCandidates = (next: SourceProvenance[]) => {
    setSavedCandidates(next);
    try {
      localStorage.setItem(CANDIDATE_STORAGE_KEY, JSON.stringify(next.slice(0, 20)));
    } catch {
      // Ignore storage quota errors
    }
  };

  const handleSaveReview = (id: string) => {
    const note = reviewDraft.trim();
    if (!note) return;
    const nowIso = new Date().toISOString();
    persistCandidates(
      savedCandidates.map((item) =>
        item.id === id
          ? { ...item, reviewNote: note, reviewedAt: nowIso }
          : item
      )
    );
    setEditingReviewId(null);
    setReviewDraft('');
  };

  const handleExternalSearch = async (forceRefresh = false) => {
    const q = webQuery.trim();
    if (q.length < 3) {
      setWebError('Masukkan minimal 3 karakter kata kunci pencarian.');
      return;
    }
    setWebLoading(true);
    setWebError(null);
    try {
      const resp = await fetch('/api/knowledge/discover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: q,
          vehicleModel: activeModelName || activeFamily.name,
          familyId: activeFamilyId,
          refresh: forceRefresh,
        }),
      });
      const contentType = resp.headers.get('content-type') || '';
      const data = contentType.includes('application/json')
        ? await resp.json()
        : { error: `Respons server tidak valid (HTTP ${resp.status}).` };
      if (!resp.ok) {
        throw new Error(data.error || 'Pencarian eksternal gagal.');
      }
      setWebSummary({
        query: data.query,
        summary: data.summary,
        retrievedAt: data.retrievedAt,
        candidates: Array.isArray(data.candidates) ? data.candidates : [],
        disclaimer: data.disclaimer,
        cached: Boolean(data.cached),
      });
      if (Array.isArray(data.candidates) && data.candidates.length > 0) {
        const merged = [
          ...data.candidates,
          ...savedCandidates.filter(
            (existing) => !data.candidates.some((c: SourceProvenance) => c.url === existing.url)
          ),
        ].slice(0, 20);
        persistCandidates(merged);
      }
    } catch (err) {
      setWebError(
        err instanceof Error ? err.message : 'Gagal terhubung ke layanan pencarian eksternal.'
      );
    } finally {
      setWebLoading(false);
    }
  };

  const handleRecordRunClick = async () => {
    setRecordingRun(true);
    try {
      await onRecordRun();
    } finally {
      setRecordingRun(false);
    }
  };

  const handleFeedbackSubmit = async () => {
    const targetRun = runs.find((r) => r.id === selectedRunId) ?? runs[0];
    if (!targetRun) return;
    await onSubmitFeedback({
      runId: targetRun.id,
      sessionId: targetRun.sessionId,
      rating: fbRating,
      actualCause: fbActualCause.trim(),
      note: fbNote.trim(),
    });
    setFbActualCause('');
    setFbNote('');
    setFbSavedNote(`Umpan balik untuk Run v${targetRun.version} tersimpan.`);
    window.setTimeout(() => setFbSavedNote(null), 4000);
  };

  const effectiveRunId = selectedRunId || runs[0]?.id || '';

  return (
    <div className="h-full overflow-y-auto px-4 sm:px-6 py-6 bg-[#0F172A]">
      <div className="max-w-6xl mx-auto space-y-5">
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-3 pb-4 border-b border-[#334155]">
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-bold text-[#F8FAFC] tracking-tight">
              Basis Data Teknis, Referensi & Riwayat Berversi
            </h1>
            <p className="text-xs sm:text-sm text-[#94A3B8]">
              Skema 5 keluarga model generik (netral merek), basis pengetahuan terfilter, pencarian data eksternal berprovenance, serta pelacakan versi run diagnosa dan umpan balik.
            </p>
          </div>
          <div className="text-xs font-mono text-[#CBD5E1] shrink-0">
            Aktif: <span className="text-[#38BDF8] font-semibold">{activeFamily.shortLabel}</span>
          </div>
        </header>

        {/* Sub-tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-[#334155] pb-2">
          {(
            [
              { id: 'families', label: 'Keluarga Motor (5)', icon: Layers },
              { id: 'rag', label: 'Referensi & Web (RAG)', icon: Globe },
              { id: 'runs', label: `Riwayat Run (${runs.length}) & Feedback`, icon: History },
            ] as { id: HubTab; label: string; icon: typeof Database }[]
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#38BDF8] text-[#0F172A]'
                    : 'bg-[#1E293B] text-[#94A3B8] hover:text-[#F8FAFC] border border-[#334155]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Tab 1: Generic 5 Vehicle Families */}
        {tab === 'families' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {VEHICLE_FAMILIES.map((fam) => {
                const isSelected = fam.id === activeFamilyId;
                return (
                  <div
                    key={fam.id}
                    className={`p-4 rounded-lg border space-y-2.5 flex flex-col justify-between transition-colors ${
                      isSelected
                        ? 'bg-[#1E293B] border-[#38BDF8]'
                        : 'bg-[#1E293B]/55 border-[#334155] hover:border-[#64748B]'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <h2 className="font-display text-sm font-bold text-[#F8FAFC]">
                          {fam.name}
                        </h2>
                        {isSelected && (
                          <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
                        )}
                      </div>
                      <p className="text-xs text-[#94A3B8] leading-relaxed">{fam.summary}</p>
                      <div className="pt-2 border-t border-[#334155]/70 space-y-1 text-[11px] font-mono">
                        <p className="text-[#CBD5E1]">
                          Kapasitas: <span className="text-[#F8FAFC]">{fam.specs.displacementCc}</span>
                        </p>
                        <p className="text-[#CBD5E1]">
                          BBM: <span className="text-[#F8FAFC]">{fam.specs.fuelDelivery}</span>
                        </p>
                        <p className="text-[#CBD5E1]">
                          Pendingin: <span className="text-[#F8FAFC]">{fam.specs.coolingSystem}</span>
                        </p>
                        <p className="text-[#CBD5E1]">
                          Transmisi: <span className="text-[#F8FAFC]">{fam.specs.transmission}</span>
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectFamily(fam.id)}
                      className={`w-full py-1.5 text-xs font-semibold rounded cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-[#10B981]/20 text-[#6EE7B7] border border-[#10B981]/40'
                          : 'bg-[#0F172A] text-[#38BDF8] border border-[#334155] hover:border-[#38BDF8]'
                      }`}
                    >
                      {isSelected ? 'Sedang Digunakan' : 'Terapkan ke Diagnosa'}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Active Family Full Blueprint §4 Spec Sheet */}
            <section className="p-4 sm:p-5 rounded-lg bg-[#1E293B]/65 border border-[#334155] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-mono text-[#94A3B8]">
                    Spesifikasi Skema Generik Aktif
                  </p>
                  <h3 className="font-display text-lg font-bold text-[#F8FAFC]">
                    {activeFamily.name}
                  </h3>
                </div>
                <span className="text-[11px] font-mono text-[#94A3B8]">
                  Sumber: {activeFamily.sourceName} · Status: Acuan Umum
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs pt-2 border-t border-[#334155]/80">
                {[
                  ['Kapasitas Mesin', activeFamily.specs.displacementCc],
                  ['Silinder & Langkah', activeFamily.specs.cylinders],
                  ['Jenis Bahan Bakar', activeFamily.specs.fuelType],
                  ['Sistem Bahan Bakar', activeFamily.specs.fuelDelivery],
                  ['Sistem Pendinginan', activeFamily.specs.coolingSystem],
                  ['Sistem Pengapian', activeFamily.specs.ignitionSystem],
                  ['Transmisi', activeFamily.specs.transmission],
                  ['Tipe Rangka', activeFamily.specs.frameType],
                  ['Sistem Rem', activeFamily.specs.brakeSystem],
                  ['Opsi ABS / CBS', activeFamily.specs.absCbsOption],
                  ['Pola Kode Mesin', activeFamily.specs.engineCodePattern],
                  ['Tahun & Pasar', `${activeFamily.specs.yearRange} · ${activeFamily.specs.market}`],
                ].map(([label, val]) => (
                  <div key={label} className="space-y-0.5">
                    <span className="text-[11px] text-[#94A3B8] block">{label}</span>
                    <span className="text-[#F8FAFC] font-medium">{val}</span>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-[#334155]/80 text-xs">
                <div className="space-y-1.5">
                  <p className="font-semibold text-[#F8FAFC]">
                    Komponen Terpetakan ({activeFamily.compatibleComponents.length})
                  </p>
                  <p className="text-[#CBD5E1] leading-relaxed">
                    {activeFamily.compatibleComponents
                      .map((id) => getComponentById(id)?.shortName ?? id)
                      .join(' · ')}
                  </p>
                </div>
                <div className="space-y-1.5">
                  <p className="font-semibold text-[#F8FAFC]">Pemeriksaan Umum Keluarga Ini</p>
                  <ul className="space-y-1 text-[#CBD5E1]">
                    {activeFamily.commonChecks.map((item) => (
                      <li key={item} className="flex items-start gap-1.5">
                        <span className="text-[#38BDF8]">·</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* Tab 2: Internal RAG & External Data Discovery */}
        {tab === 'rag' && (
          <div className="space-y-5">
            {/* Internal Knowledge Base (Applicability Filtered) */}
            <section className="p-4 sm:p-5 rounded-lg bg-[#1E293B]/65 border border-[#334155] space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-bold text-[#F8FAFC] inline-flex items-center gap-2">
                    <Database className="w-4 h-4 text-[#38BDF8]" />
                    Basis Pengetahuan Internal (Terfilter {activeFamily.shortLabel})
                  </h2>
                  <p className="text-[11px] text-[#94A3B8]">
                    Dokumen difilter ketat menurut kecocokan keluarga motor sebelum dikirim sebagai konteks AI Mekanik.
                  </p>
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={ragQuery}
                    onChange={(e) => setRagQuery(e.target.value)}
                    placeholder="Filter topik (mis. busi, aki, CVT)..."
                    className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-[#0F172A] border border-[#334155] rounded text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:border-[#38BDF8]"
                  />
                </div>
              </div>

              {filteredInternalDocs.length === 0 ? (
                <p className="text-xs text-[#94A3B8]">
                  Tidak ada dokumen internal yang cocok dengan filter tersebut pada keluarga {activeFamily.shortLabel}.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {filteredInternalDocs.map((doc) => (
                    <article
                      key={doc.id}
                      className="p-3 rounded-md bg-[#0F172A]/85 border border-[#334155] space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-[#94A3B8]">
                        <span>
                          Tier {doc.sourceTier} · {DOC_TYPE_LABELS[doc.docType]}
                        </span>
                        <span>Pembaruan {doc.updatedAt}</span>
                      </div>
                      <h3 className="text-xs font-bold text-[#F8FAFC]">{doc.title}</h3>
                      <p className="text-xs text-[#CBD5E1] leading-relaxed">{doc.excerpt}</p>
                      <p className="text-[10px] font-mono text-[#6EE7B7]">
                        Sumber: {doc.sourceName} (Acuan Umum)
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </section>

            {/* External Data Discovery with Google Search Grounding */}
            <section className="p-4 sm:p-5 rounded-lg bg-[#1E293B]/65 border border-[#334155] space-y-3.5">
              <div className="space-y-1">
                <h2 className="font-display text-base font-bold text-[#F8FAFC] inline-flex items-center gap-2">
                  <Globe className="w-4 h-4 text-[#38BDF8]" />
                  Pencarian Data Eksternal (Dipisahkan sebagai Kandidat)
                </h2>
                <p className="text-xs text-[#94A3B8]">
                  Hasil web eksternal dicari melalui grounding dan tidak otomatis menjadi fakta database internal. Setiap sumber menyimpan asal URL, waktu ambil, dan tingkat prioritas (1–6).
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={webQuery}
                  onChange={(e) => setWebQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void handleExternalSearch();
                  }}
                  placeholder="Contoh: tekanan fuel pump skutik 125cc atau celah busi standar..."
                  className="flex-1 px-3 py-2 text-xs bg-[#0F172A] border border-[#334155] rounded-md text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:border-[#38BDF8]"
                />
                <button
                  type="button"
                  disabled={webLoading}
                  onClick={() => void handleExternalSearch()}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold bg-[#38BDF8] text-[#0F172A] hover:bg-[#7DD3FC] rounded-md cursor-pointer disabled:opacity-50 shrink-0"
                >
                  {webLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Search className="w-3.5 h-3.5" />
                  )}
                  Cari Referensi Web
                </button>
              </div>

              {webError && (
                <p className="text-xs text-[#FCA5A5] inline-flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                  {webError}
                </p>
              )}

              {webSummary && (
                <div className="p-3.5 rounded-md bg-[#0F172A] border border-[#334155] space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#94A3B8]">
                    <div className="flex flex-wrap items-center gap-2">
                      <span>Query: {webSummary.query}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] border ${
                          webSummary.cached
                            ? 'bg-[#38BDF8]/10 border-[#38BDF8]/40 text-[#7DD3FC]'
                            : 'bg-[#10B981]/10 border-[#10B981]/40 text-[#6EE7B7]'
                        }`}
                      >
                        {webSummary.cached ? 'Dari Cache Server' : 'Pencarian Baru'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span>Diambil: {new Date(webSummary.retrievedAt).toLocaleString('id-ID')}</span>
                      <button
                        type="button"
                        disabled={webLoading}
                        onClick={() => void handleExternalSearch(true)}
                        className="px-2 py-0.5 rounded bg-[#1E293B] border border-[#334155] text-[#CBD5E1] hover:text-[#F8FAFC] hover:border-[#64748B] disabled:opacity-50 cursor-pointer"
                      >
                        Refresh
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-[#F8FAFC] whitespace-pre-line leading-relaxed">
                    {webSummary.summary}
                  </p>
                  <p className="text-[11px] text-[#FCD34D] inline-flex items-start gap-1.5">
                    <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>{webSummary.disclaimer}</span>
                  </p>
                </div>
              )}

              {/* Source Priority Table */}
              <details className="text-xs bg-[#0F172A]/60 border border-[#334155] rounded-md p-3">
                <summary className="cursor-pointer font-semibold text-[#CBD5E1]">
                  Skema Prioritas Sumber Data (Tier 1–6)
                </summary>
                <div className="mt-2.5 space-y-1.5 text-[11px]">
                  {SOURCE_PRIORITY_TIERS.map((row) => (
                    <div
                      key={row.tier}
                      className="grid grid-cols-12 gap-2 py-1 border-t border-[#334155]/60"
                    >
                      <span className="col-span-2 font-mono text-[#38BDF8]">Tier {row.tier}</span>
                      <span className="col-span-5 text-[#F8FAFC] font-medium">{row.label}</span>
                      <span className="col-span-3 text-[#94A3B8]">{row.treatment}</span>
                      <span className="col-span-2 font-mono text-right text-[#CBD5E1]">
                        {row.trustLevel}
                      </span>
                    </div>
                  ))}
                </div>
              </details>

              {/* Saved External Candidate Queue */}
              <div className="space-y-2 pt-2 border-t border-[#334155]/80">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-[#F8FAFC]">
                    Antrean Kandidat Data Eksternal ({savedCandidates.length})
                  </h3>
                  {savedCandidates.length > 0 && (
                    <button
                      type="button"
                      onClick={() => persistCandidates([])}
                      className="text-[11px] text-[#94A3B8] hover:text-[#FCA5A5] cursor-pointer"
                    >
                      Bersihkan antrean
                    </button>
                  )}
                </div>

                {savedCandidates.length === 0 ? (
                  <p className="text-xs text-[#94A3B8]">
                    Belum ada kandidat referensi web tersimpan. Jalankan pencarian di atas untuk mengumpulkan tautan berprovenance.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {savedCandidates.map((src) => (
                      <div
                        key={src.id}
                        className="p-3 rounded-md bg-[#0F172A]/85 border border-[#334155] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                      >
                        <div className="space-y-0.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono">
                            <span className="text-[#FCD34D]">Kandidat · Belum terverifikasi</span>
                            <span className="text-[#38BDF8]">
                              Tier {src.sourceTier} ({src.trustLevel})
                            </span>
                            <span className="text-[#94A3B8]">{src.applicableModel}</span>
                          </div>
                          <p className="font-semibold text-[#F8FAFC] truncate">{src.sourceName}</p>
                          <p className="text-[11px] text-[#94A3B8]">{src.summary}</p>
                          <p className="text-[10px] text-[#64748B] font-mono">
                            {new Date(src.retrievedAt).toLocaleString('id-ID')}
                            {src.licenseNote && <span className="ml-2 text-xs text-[#94A3B8]">| {src.licenseNote}</span>}
                          </p>
                          {(src.reviewedAt || src.reviewNote) && (
                            <p className="text-[10px] text-[#64748B] font-mono">
                              <span className="text-[#38BDF8]">Catatan review:</span>{' '}
                              {src.reviewedAt ? new Date(src.reviewedAt).toLocaleString('id-ID') : 'Tanggal review belum disimpan'}
                              {src.reviewNote && <span className="ml-2 text-xs text-[#94A3B8]">{src.reviewNote}</span>}
                            </p>
                          )}
                          {editingReviewId === src.id && (
                            <div className="pt-1.5 flex flex-col sm:flex-row gap-2">
                              <input
                                type="text"
                                value={reviewDraft}
                                onChange={(e) => setReviewDraft(e.target.value)}
                                placeholder="Catatan pemeriksaan (tetap berstatus kandidat)"
                                className="flex-1 px-2 py-1 text-[11px] bg-[#1E293B] border border-[#334155] rounded text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:border-[#38BDF8]"
                              />
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleSaveReview(src.id)}
                                  className="px-2.5 py-1 text-[11px] font-medium bg-[#38BDF8] text-[#0F172A] rounded cursor-pointer hover:bg-[#7DD3FC]"
                                >
                                  Simpan
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingReviewId(null);
                                    setReviewDraft('');
                                  }}
                                  className="px-2 py-1 text-[11px] text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
                                >
                                  Batal
                                </button>
                              </div>
                            </div>
                          )}

                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingReviewId(src.id);
                              setReviewDraft(src.reviewNote ?? '');
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium bg-[#1E293B] border border-[#334155] text-[#CBD5E1] hover:border-[#38BDF8] hover:text-[#F8FAFC] rounded cursor-pointer"
                          >
                            {src.reviewNote ? 'Edit Review' : 'Catatan'}
                          </button>
                          {src.url && (
                            <a
                              href={src.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium bg-[#1E293B] border border-[#334155] text-[#38BDF8] hover:border-[#38BDF8] rounded"
                            >
                              Buka <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                          <button
                            type="button"
                            aria-label="Hapus kandidat sumber"
                            onClick={() =>
                              persistCandidates(savedCandidates.filter((item) => item.id !== src.id))
                            }
                            className="p-1.5 text-[#64748B] hover:text-[#FCA5A5] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </div>
        )}

        {/* Tab 3: Versioned Diagnosis Runs & Feedback */}
        {tab === 'runs' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Versioned Runs List */}
            <section className="lg:col-span-2 p-4 sm:p-5 rounded-lg bg-[#1E293B]/65 border border-[#334155] space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-bold text-[#F8FAFC]">
                    Riwayat Proses Analisis Berversi (diagnosis_runs)
                  </h2>
                  <p className="text-[11px] text-[#94A3B8]">
                    Setiap iterasi disimpan sebagai versi baru yang tidak menimpa hasil sebelumnya.{' '}
                    {cloudSignedIn ? 'Sinkron otomatis ke Garasi Cloud.' : 'Tersimpan lokal (masuk Google di tab Diagnosa untuk sinkron cloud).'}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={recordingRun}
                  onClick={() => void handleRecordRunClick()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#38BDF8] text-[#0F172A] hover:bg-[#7DD3FC] rounded-md cursor-pointer disabled:opacity-50"
                >
                  {recordingRun ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Plus className="w-3.5 h-3.5" />
                  )}
                  Catat Run v{runs.length + 1}
                </button>
              </div>

              {runs.length === 0 ? (
                <p className="text-xs text-[#94A3B8]">
                  Belum ada snapshot versi tercatat. Klik &quot;Catat Run v1&quot; untuk menyimpan hasil diagnosa saat ini secara permanen.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {runs.map((r) => {
                    const runFbs = feedbacks.filter((f) => f.runId === r.id);
                    const selected = effectiveRunId === r.id;
                    return (
                      <article
                        key={r.id}
                        onClick={() => setSelectedRunId(r.id)}
                        className={`p-3 rounded-md border space-y-1.5 text-xs cursor-pointer transition-colors ${
                          selected
                            ? 'bg-[#0F172A] border-[#38BDF8]'
                            : 'bg-[#0F172A]/75 border-[#334155] hover:border-[#64748B]'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono font-bold text-[#38BDF8]">
                            v{r.version} · {r.topComponent}
                          </span>
                          <span className="font-mono text-[10px] text-[#94A3B8]">
                            {r.safetyLevel} · {new Date(r.createdAt).toLocaleString('id-ID')}
                          </span>
                        </div>
                        <p className="text-[#F8FAFC] font-medium">{r.motorName}</p>
                        <p className="text-[#CBD5E1] leading-relaxed">{r.summary}</p>
                        {r.candidateSummary && (
                          <p className="text-[11px] text-[#94A3B8] font-mono">
                            Kandidat: {r.candidateSummary}
                          </p>
                        )}
                        <div className="flex flex-wrap items-center gap-3 text-[10px] font-mono text-[#94A3B8] pt-1 border-t border-[#334155]/60">
                          <span>Gejala: {r.symptoms.join(', ') || 'Cek umum'}</span>
                          <span>Referensi RAG: {r.sourcesCount}</span>
                          {runFbs.length > 0 && (
                            <span className="text-[#6EE7B7]">
                              Feedback: {RATING_LABELS[runFbs[0].rating]}
                            </span>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Feedback Panel */}
            <section className="p-4 sm:p-5 rounded-lg bg-[#1E293B]/65 border border-[#334155] space-y-3 h-fit">
              <h2 className="font-display text-base font-bold text-[#F8FAFC] inline-flex items-center gap-2">
                <MessageSquarePlus className="w-4 h-4 text-[#38BDF8]" />
                Umpan Balik Hasil Nyata
              </h2>
              <p className="text-xs text-[#94A3B8]">
                Catat apakah analisa diagnosa cocok dengan temuan fisik di bengkel untuk evaluasi kualitas.
              </p>

              {runs.length === 0 ? (
                <p className="text-xs text-[#64748B]">
                  Catat minimal satu Run diagnosa terlebih dahulu untuk mengirim umpan balik.
                </p>
              ) : (
                <div className="space-y-3 text-xs">
                  <label className="block space-y-1">
                    <span className="text-[11px] text-[#94A3B8]">Target Versi Run</span>
                    <select
                      value={effectiveRunId}
                      onChange={(e) => setSelectedRunId(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-[#0F172A] border border-[#334155] rounded text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
                    >
                      {runs.map((r) => (
                        <option key={r.id} value={r.id}>
                          v{r.version} - {r.topComponent} ({r.motorName})
                        </option>
                      ))}
                    </select>
                  </label>

                  <div className="space-y-1">
                    <span className="text-[11px] text-[#94A3B8] block">Evaluasi Akurasi</span>
                    <div className="grid grid-cols-1 gap-1.5">
                      {(['helpful', 'partial', 'wrong'] as FeedbackRating[]).map((rKey) => (
                        <button
                          key={rKey}
                          type="button"
                          onClick={() => setFbRating(rKey)}
                          className={`px-3 py-1.5 text-left rounded border text-xs cursor-pointer transition-colors ${
                            fbRating === rKey
                              ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#F8FAFC] font-semibold'
                              : 'bg-[#0F172A] border-[#334155] text-[#94A3B8] hover:text-[#F8FAFC]'
                          }`}
                        >
                          {RATING_LABELS[rKey]}
                        </button>
                      ))}
                    </div>
                  </div>

                  <label className="block space-y-1">
                    <span className="text-[11px] text-[#94A3B8]">
                      Penyebab Nyata (opsional)
                    </span>
                    <input
                      type="text"
                      value={fbActualCause}
                      onChange={(e) => setFbActualCause(e.target.value)}
                      maxLength={160}
                      placeholder="Mis. fuel pump lemah 28 PSI"
                      className="w-full px-2.5 py-1.5 bg-[#0F172A] border border-[#334155] rounded text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:border-[#38BDF8]"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="text-[11px] text-[#94A3B8]">Catatan Tambahan</span>
                    <textarea
                      rows={3}
                      value={fbNote}
                      onChange={(e) => setFbNote(e.target.value)}
                      maxLength={400}
                      placeholder="Langkah perbaikan yang benar-benar berhasil..."
                      className="w-full px-2.5 py-1.5 bg-[#0F172A] border border-[#334155] rounded text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:border-[#38BDF8] resize-none"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => void handleFeedbackSubmit()}
                    className="w-full py-2 font-semibold bg-[#38BDF8] text-[#0F172A] hover:bg-[#7DD3FC] rounded cursor-pointer"
                  >
                    Simpan Umpan Balik
                  </button>

                  {fbSavedNote && (
                    <p className="text-[11px] text-[#6EE7B7] font-medium">{fbSavedNote}</p>
                  )}

                  {feedbacks.length > 0 && (
                    <div className="pt-3 border-t border-[#334155]/70 space-y-2">
                      <p className="text-[11px] font-mono text-[#94A3B8]">
                        Riwayat Umpan Balik ({feedbacks.length})
                      </p>
                      {feedbacks.slice(0, 4).map((fb) => (
                        <div
                          key={fb.id}
                          className="p-2 rounded bg-[#0F172A] border border-[#334155] text-[11px] space-y-0.5"
                        >
                          <p className="font-semibold text-[#F8FAFC]">
                            {RATING_LABELS[fb.rating]}
                          </p>
                          {fb.actualCause && (
                            <p className="text-[#38BDF8]">Aktual: {fb.actualCause}</p>
                          )}
                          {fb.note && <p className="text-[#94A3B8]">{fb.note}</p>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
