import { type ChangeEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import {
  MIL_CODES,
  MOTOR_MODEL_PRESETS,
  MOTOR_PROFILES,
  SENSORY_INDICATORS,
  SYMPTOM_OPTIONS,
  TROUBLESHOOTING_STEPS,
  getComponentById,
} from '../data/motorData.ts';
import {
  MOTOR_BRAND_LABELS,
  getMotorModelById,
  getMotorModelsByBrand,
} from '../data/motorModels.ts';
import {
  AnswerValue,
  AudienceMode,
  ComplaintMedia,
  DiagnosisCandidate,
  DynamicFollowupQuestion,
  LikelihoodTier,
  MechanicMeasurements,
  MotorBrand,
  MotorCategory,
  MotorModelSpec,
  SafetyAssessment,
  SavedSession,
  SensoryGroup,
  SymptomCategory,
  SymptomInterpretation,
  VehicleFamilyId,
  VehicleMeta,
} from '../types/motolens.ts';
import {
  LIKELIHOOD_LABEL,
  evaluateSafety,
  parseSymptomIntent,
} from '../lib/safetyEngine.ts';
import { SafetyBanner } from './SafetyBanner.tsx';
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  HelpCircle,
  Search,
  ArrowRight,
  History,
  ChevronLeft,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  FileText,
  Wrench,
  Gauge,
  User,
  Info,
  Mic,
  MicOff,
  Camera,
  Video,
  X,
  ClipboardCheck,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';

type DiagInputMode = 'symptoms' | 'sensory' | 'mil' | 'ai';

const SYMPTOM_CATS: { id: SymptomCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'Semua' },
  { id: 'mesin_bbm', label: 'Mesin/BBM' },
  { id: 'cvt_transmisi', label: 'CVT/Gigi' },
  { id: 'kelistrikan', label: 'Listrik' },
  { id: 'pendingin_pelumas', label: 'Panas/Oli' },
];

const SENSORY_GROUPS: { id: SensoryGroup; title: string }[] = [
  { id: 'sound', title: 'Suara Mesin' },
  { id: 'smoke', title: 'Warna Asap Knalpot' },
  { id: 'spark_color', title: 'Kondisi & Warna Busi' },
];

const OCCURRENCE_OPTIONS = [
  'Mesin dingin / pagi',
  'Mesin panas / macet',
  'Saat digas / menanjak',
  'Putaran atas (RPM tinggi)',
  'Saat hujan / basah',
  'Langsam / idle',
  'Baru setelah servis',
];

const LIKELIHOOD_COLOR: Record<LikelihoodTier, string> = {
  STRONG: 'text-[#FCA5A5]',
  MEDIUM: 'text-[#FCD34D]',
  LOW: 'text-[#7DD3FC]',
  UNDETERMINED: 'text-[#94A3B8]',
};

interface DiagnosticPanelProps {
  audienceMode: AudienceMode;
  onChangeAudienceMode: (mode: AudienceMode) => void;
  safetyAssessment: SafetyAssessment;
  mechanicMeasurements: MechanicMeasurements;
  onChangeMeasurements: (next: MechanicMeasurements) => void;
  motorBrand?: MotorBrand;
  onChangeMotorBrand?: (brand: MotorBrand) => void;
  motorCategory: MotorCategory;
  vehicleFamilyId?: VehicleFamilyId;
  onChangeMotorCategory: (cat: MotorCategory) => void;
  selectedModelId?: string | null;
  onSelectCuratedModel?: (model: MotorModelSpec | null) => void;
  selectedModelName: string;
  onChangeModelName: (model: string) => void;
  vehicleMeta: VehicleMeta;
  onChangeVehicleMeta: (next: VehicleMeta) => void;
  odometerKm: number;
  onChangeOdometerKm: (km: number) => void;
  oilAgeKm: number;
  onChangeOilAgeKm: (km: number) => void;
  selectedSymptoms: string[];
  onToggleSymptom: (id: string) => void;
  selectedSensory: string[];
  onToggleSensory: (id: string) => void;
  occurrenceConditions: string[];
  onToggleCondition: (cond: string) => void;
  milInput: string;
  onChangeMilInput: (val: string) => void;
  answers: Record<string, AnswerValue>;
  onAnswerStep: (stepId: string, ans: AnswerValue) => void;
  onResetAnswers: () => void;
  dynamicQuestions: DynamicFollowupQuestion[];
  onAddDynamicQuestions: (qs: DynamicFollowupQuestion[]) => void;
  privacyConsent: boolean;
  onChangePrivacyConsent: (val: boolean) => void;
  candidates: DiagnosisCandidate[];
  onFocusComponent: (id: string) => void;
  onAskAiForDiagnosis: () => void;
  onOpenReport: () => void;
  onOpenChecklist: (componentId?: string) => void;
  onApplyAiDiagnosis: (payload: {
    summary: string;
    urgency: string;
    safety?: SafetyAssessment;
    symptom_interpretation?: SymptomInterpretation;
    unresolved_questions?: string[];
    candidates: {
      componentId: string;
      status: 'CRITICAL' | 'WARNING';
      likelihood?: LikelihoodTier;
      reason: string;
      evidenceFor?: string[];
      evidenceAgainst?: string[];
      checks?: string[];
    }[];
    firstCheckTip: string;
  }) => void;
  onSendComplaintMediaToChat: (text: string, media: ComplaintMedia) => void;
  savedSessions: SavedSession[];
  cloudSlot?: ReactNode;
}

export function DiagnosticPanel({
  audienceMode,
  onChangeAudienceMode,
  safetyAssessment,
  mechanicMeasurements,
  onChangeMeasurements,
  motorBrand = 'universal',
  onChangeMotorBrand,
  motorCategory,
  vehicleFamilyId,
  onChangeMotorCategory,
  selectedModelId,
  onSelectCuratedModel,
  selectedModelName,
  onChangeModelName,
  vehicleMeta,
  onChangeVehicleMeta,
  odometerKm,
  onChangeOdometerKm,
  oilAgeKm,
  onChangeOilAgeKm,
  selectedSymptoms,
  onToggleSymptom,
  selectedSensory,
  onToggleSensory,
  occurrenceConditions,
  onToggleCondition,
  milInput,
  onChangeMilInput,
  answers,
  onAnswerStep,
  onResetAnswers,
  dynamicQuestions,
  onAddDynamicQuestions,
  privacyConsent,
  onChangePrivacyConsent,
  candidates,
  onFocusComponent,
  onAskAiForDiagnosis,
  onOpenReport,
  onOpenChecklist,
  onApplyAiDiagnosis,
  onSendComplaintMediaToChat,
  savedSessions,
  cloudSlot,
}: DiagnosticPanelProps) {
  const [inputMode, setInputMode] = useState<DiagInputMode>('symptoms');
  const [symptomCat, setSymptomCat] = useState<SymptomCategory | 'all'>('all');
  const [symptomSearch, setSymptomSearch] = useState('');
  const [expandedCandId, setExpandedCandId] = useState<string | null>(null);
  const [showMeasureForm, setShowMeasureForm] = useState(true);
  const [openSections, setOpenSections] = useState({
    motor: true,
    symptoms: true,
    questions: true,
    results: true,
  });
  const toggleSection = (key: keyof typeof openSections) =>
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  const [treeIdx, setTreeIdx] = useState(0);
  const [blinkLong, setBlinkLong] = useState(0);
  const [blinkShort, setBlinkShort] = useState(0);

  const [freeText, setFreeText] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [qLoading, setQLoading] = useState(false);
  const [qError, setQError] = useState<string | null>(null);
  const [aiSummary, setAiSummary] = useState<{
    summary: string;
    urgency: string;
    firstCheckTip: string;
    interpretation?: SymptomInterpretation;
    unresolvedQuestions?: string[];
  } | null>(null);

  // Voice & media attachment states
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [media, setMedia] = useState<ComplaintMedia | null>(null);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);
  const mediaInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const isMechanic = audienceMode === 'mechanic';
  const activeProfile = MOTOR_PROFILES.find((m) => m.id === motorCategory)!;
  const modelPresets = MOTOR_MODEL_PRESETS[motorCategory] ?? [];

  const liveFreeTextSafety =
    inputMode === 'ai' && freeText.trim().length >= 5
      ? evaluateSafety({ text: freeText })
      : null;

  const activeSafety =
    liveFreeTextSafety && liveFreeTextSafety.level === 'CRITICAL'
      ? liveFreeTextSafety
      : safetyAssessment;

  const trimmedMil = milInput.trim().toUpperCase();
  const matchedMils = trimmedMil
    ? MIL_CODES.filter(
        (c) => c.code === trimmedMil || c.obd2?.toUpperCase() === trimmedMil
      )
    : [];

  const filteredSymptoms = SYMPTOM_OPTIONS.filter((sym) => {
    if (symptomCat !== 'all' && sym.category !== symptomCat) return false;
    const q = symptomSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      sym.label.toLowerCase().includes(q) ||
      sym.description.toLowerCase().includes(q)
    );
  });

  const linkedSymptomIds = new Set<string>(selectedSymptoms);
  selectedSensory.forEach((sid) => {
    const ind = SENSORY_INDICATORS.find((i) => i.id === sid);
    ind?.linkedSymptoms?.forEach((ls) => linkedSymptomIds.add(ls));
  });

  const staticQuestions = TROUBLESHOOTING_STEPS.filter((step) =>
    step.symptomIds.some((sid) => linkedSymptomIds.has(sid))
  );

  // Merge static tree questions + dynamic AI follow-up interview questions
  const combinedQuestions = [
    ...staticQuestions.map((s) => ({
      id: s.id,
      question: s.question,
      detail: s.detail,
      isDynamic: false,
      purpose: '',
      yesNote: s.yesEffect.note,
      noNote: s.noEffect.note,
    })),
    ...dynamicQuestions.map((d) => ({
      id: d.id,
      question: d.question,
      detail: d.detail,
      isDynamic: true,
      purpose: d.purpose,
      yesNote: 'Jawaban "Ya" dicatat sebagai petunjuk lanjutan untuk AI Mekanik.',
      noNote: 'Jawaban "Tidak" dicatat untuk membantu menyingkirkan kemungkinan ini.',
    })),
  ];

  const safeTreeIdx =
    combinedQuestions.length > 0
      ? Math.min(treeIdx, combinedQuestions.length - 1)
      : 0;
  const activeStep = combinedQuestions[safeTreeIdx];
  const answeredCount = combinedQuestions.filter((q) => Boolean(answers[q.id])).length;

  const activeSensoryItems = SENSORY_INDICATORS.filter((i) =>
    selectedSensory.includes(i.id)
  );

  const filledMeasurementCount = Object.values(mechanicMeasurements).filter((v) =>
    Boolean(v && v.trim())
  ).length;

  const applyBlinkCount = (nextLong: number, nextShort: number) => {
    setBlinkLong(nextLong);
    setBlinkShort(nextShort);
    const total = nextLong * 10 + nextShort;
    onChangeMilInput(total > 0 ? String(total) : '');
  };

  const toggleVoiceInput = () => {
    setVoiceError(null);
    if (!privacyConsent) {
      setVoiceError('Centang persetujuan privasi terlebih dahulu sebelum memakai suara.');
      return;
    }
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        continuous: boolean;
        interimResults: boolean;
        onresult: (ev: { results: ArrayLike<{ 0: { transcript: string } }> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        continuous: boolean;
        interimResults: boolean;
        onresult: (ev: { results: ArrayLike<{ 0: { transcript: string } }> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoiceError('Browser ini belum mendukung dikte suara. Silakan ketik keluhan Anda.');
      return;
    }
    try {
      const rec = new SpeechRec();
      rec.lang = 'id-ID';
      rec.continuous = false;
      rec.interimResults = false;
      rec.onresult = (ev) => {
        const lastIdx = ev.results.length - 1;
        const transcript = ev.results[lastIdx]?.[0]?.transcript?.trim();
        if (transcript) {
          setFreeText((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      };
      rec.onerror = () => {
        setVoiceError('Mikrofon gagal menangkap suara. Pastikan izin mikrofon aktif.');
        setListening(false);
      };
      rec.onend = () => setListening(false);
      recognitionRef.current = rec;
      setListening(true);
      rec.start();
    } catch {
      setVoiceError('Tidak dapat memulai input suara di perangkat ini.');
      setListening(false);
    }
  };

  const handleMediaSelect = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setMediaError(null);

    const isImg = file.type.startsWith('image/');
    const isVid = file.type.startsWith('video/');
    if (!isImg && !isVid) {
      setMediaError('Pilih file foto (JPG/PNG/WebP) atau klip video pendek (MP4/WebM).');
      return;
    }
    if (isImg && file.size > 5 * 1024 * 1024) {
      setMediaError('Ukuran foto maksimal 5 MB.');
      return;
    }
    if (isVid && file.size > 15 * 1024 * 1024) {
      setMediaError('Ukuran klip video maksimal 15 MB.');
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    if (isVid) {
      setMedia({
        kind: 'video',
        fileName: file.name,
        mimeType: file.type,
        sizeBytes: file.size,
        previewUrl,
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result);
      setMedia({
        kind: 'image',
        fileName: file.name,
        mimeType: file.type,
        sizeBytes: file.size,
        previewUrl: dataUrl,
        base64: dataUrl.split(',')[1] || '',
      });
    };
    reader.onerror = () => setMediaError('Gagal membaca file foto.');
    reader.readAsDataURL(file);
  };

  const handleGenerateFollowupQuestions = async () => {
    setQLoading(true);
    setQError(null);
    try {
      const symLabels = selectedSymptoms
        .map((id) => SYMPTOM_OPTIONS.find((s) => s.id === id)?.label)
        .filter(Boolean) as string[];
      const sensLabels = selectedSensory
        .map((id) => SENSORY_INDICATORS.find((s) => s.id === id)?.label)
        .filter(Boolean) as string[];
      const answered = combinedQuestions
        .filter((q) => Boolean(answers[q.id]))
        .map((q) => ({
          question: q.question,
          answer:
            answers[q.id] === 'yes'
              ? 'Ya'
              : answers[q.id] === 'no'
              ? 'Tidak'
              : 'Tidak tahu',
        }));

      const resp = await fetch('/api/diagnosis/questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          motorModel: `${selectedModelName || activeProfile.name} (${activeProfile.fuelSystem}, ${odometerKm} km)`,
          description: freeText.trim(),
          symptoms: symLabels,
          sensoryFindings: sensLabels,
          conditions: occurrenceConditions,
          answered,
          audienceMode,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Gagal membuat pertanyaan lanjutan AI.');
      if (Array.isArray(data.questions) && data.questions.length > 0) {
        const startIdx = combinedQuestions.length;
        onAddDynamicQuestions(data.questions);
        setTreeIdx(startIdx);
      }
    } catch (err) {
      setQError(err instanceof Error ? err.message : 'Gagal menghubungi AI.');
    } finally {
      setQLoading(false);
    }
  };

  const handleAnalyzeFreeText = async () => {
    if (!freeText.trim() && !media) return;
    if (media && !privacyConsent) {
      setAiError('Centang persetujuan privasi terlebih dahulu sebelum mengirim foto/video.');
      return;
    }
    if (media?.kind === 'image' && media.base64) {
      onSendComplaintMediaToChat(
        freeText.trim() || 'Tolong analisa foto komponen dari formulir keluhan ini.',
        media
      );
      return;
    }

    setAiLoading(true);
    setAiError(null);
    const enrichedDesc = [
      freeText.trim(),
      occurrenceConditions.length > 0 ? `Kondisi kejadian: ${occurrenceConditions.join(', ')}.` : '',
      media?.kind === 'video' ? `(Lampiran video pendek dicatat: ${media.fileName})` : '',
    ]
      .filter(Boolean)
      .join(' ');
    const fallbackIntent = parseSymptomIntent(enrichedDesc);
    try {
      const resp = await fetch('/api/diagnose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description: enrichedDesc,
          motorModel: `${selectedModelName || activeProfile.name} ${vehicleMeta.year ? `(${vehicleMeta.year})` : ''} (${activeProfile.fuelSystem}, ${odometerKm} km)`,
          vehicleFamilyId,
          milCode: trimmedMil || null,
          audienceMode,
          measurements: mechanicMeasurements,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Gagal menganalisa keluhan.');
      }
      setAiSummary({
        summary: data.summary,
        urgency: data.urgency,
        firstCheckTip: data.firstCheckTip,
        interpretation: data.symptom_interpretation ?? fallbackIntent,
        unresolvedQuestions: Array.isArray(data.unresolved_questions)
          ? data.unresolved_questions
          : [],
      });
      onApplyAiDiagnosis(data);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Terjadi gangguan jaringan.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleAnswerWizard = (ans: AnswerValue) => {
    if (!activeStep) return;
    onAnswerStep(activeStep.id, ans);
    if (safeTreeIdx < combinedQuestions.length - 1) {
      setTreeIdx(safeTreeIdx + 1);
    }
  };

  const updateMeasurement = (key: keyof MechanicMeasurements, value: string) => {
    onChangeMeasurements({ ...mechanicMeasurements, [key]: value });
  };

  const quickMilChips = ['7', '8', '12', '15', '21', '29', '33', '37', '39', '42', '46', '52', '54'];

  return (
    <div className="h-full overflow-y-auto px-4 py-4 space-y-5">
      {/* Mode Penyajian: Owner vs Mechanic Mode */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-[#94A3B8]">
            Mode Tampilan
          </span>
          <div
            role="radiogroup"
            aria-label="Mode tampilan pengguna"
            className="inline-flex p-0.5 bg-[#1E293B] border border-[#334155] rounded-md"
          >
            <button
              type="button"
              role="radio"
              aria-checked={!isMechanic}
              onClick={() => onChangeAudienceMode('owner')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded cursor-pointer transition-colors ${
                !isMechanic
                  ? 'bg-[#38BDF8] text-[#0F172A] font-semibold'
                  : 'text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              <User className="w-3 h-3" /> Pemilik
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={isMechanic}
              onClick={() => onChangeAudienceMode('mechanic')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded cursor-pointer transition-colors ${
                isMechanic
                  ? 'bg-[#F59E0B] text-[#0F172A] font-semibold'
                  : 'text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              <Gauge className="w-3 h-3" /> Mekanik
            </button>
          </div>
        </div>

        <SafetyBanner
          safety={activeSafety}
          compact={activeSafety.level === 'NORMAL' || activeSafety.level === 'CAUTION'}
        />
      </div>

      {/* Step 1: Identifikasi Motor Berurutan & Konfirmasi Varian */}
      <section className="space-y-2.5 pt-3 border-t border-[#334155]/70">
        <button
          type="button"
          onClick={() => toggleSection('motor')}
          aria-expanded={openSections.motor}
          className="w-full flex items-center justify-between gap-2 text-left cursor-pointer group"
        >
          <div className="flex items-center gap-2 min-w-0">
            <h3 className="text-xs font-semibold text-[#94A3B8] group-hover:text-[#F8FAFC] transition-colors">
              1. Identifikasi Motor & Konfirmasi
            </h3>
            {vehicleMeta.confirmed && (
              <span className="inline-flex items-center gap-1 text-[10px] font-mono text-[#6EE7B7]">
                <CheckCircle2 className="w-3 h-3" /> Terkonfirmasi
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {!openSections.motor && (
              <span className="text-[10px] font-mono text-[#7DD3FC] max-w-[140px] truncate">
                {selectedModelName || activeProfile.name}
              </span>
            )}
            {openSections.motor ? (
              <ChevronUp className="w-3.5 h-3.5 text-[#94A3B8]" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-[#94A3B8]" />
            )}
          </div>
        </button>

        {openSections.motor && (
          <div className="space-y-2.5">

        <div className="grid grid-cols-2 gap-1.5">
          {MOTOR_PROFILES.map((profile) => {
            const active = motorCategory === profile.id;
            return (
              <button
                key={profile.id}
                type="button"
                onClick={() => {
                  onChangeMotorCategory(profile.id);
                  const firstModel = MOTOR_MODEL_PRESETS[profile.id]?.[0] ?? profile.name;
                  onChangeModelName(firstModel);
                  onChangeVehicleMeta({ ...vehicleMeta, confirmed: false });
                }}
                className={`text-left px-3 py-2 rounded-md border text-xs transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#38BDF8]/12 border-[#38BDF8] text-[#F8FAFC]'
                    : 'bg-[#1E293B]/60 border-[#334155] text-[#CBD5E1] hover:border-[#64748B]'
                }`}
              >
                <div className="font-semibold leading-snug">{profile.name}</div>
                <div className="text-[11px] text-[#94A3B8] truncate mt-0.5">
                  {profile.transmission}
                </div>
              </button>
            );
          })}
        </div>

        <div className="space-y-1.5">
          {onChangeMotorBrand && onSelectCuratedModel && (
            <div className="space-y-1.5 pb-1">
              <div className="flex flex-wrap gap-1">
                {(['universal', 'honda', 'yamaha', 'suzuki', 'kawasaki'] as MotorBrand[]).map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => {
                      onChangeMotorBrand(b);
                      if (selectedModelId) {
                        const cur = getMotorModelById(selectedModelId);
                        if (cur && b !== 'universal' && cur.brand !== b) {
                          onSelectCuratedModel(null);
                        }
                      }
                    }}
                    className={`px-2 py-1 rounded text-[11px] font-medium border cursor-pointer transition-colors ${
                      motorBrand === b
                        ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#7DD3FC]'
                        : 'bg-[#0F172A] border-[#334155] text-[#94A3B8] hover:text-[#F8FAFC]'
                    }`}
                  >
                    {b === 'universal' ? 'Semua' : MOTOR_BRAND_LABELS[b]}
                  </button>
                ))}
              </div>
              <select
                aria-label="Pilih model motor spesifik"
                value={selectedModelId ?? ''}
                onChange={(e) => {
                  const chosen = e.target.value ? getMotorModelById(e.target.value) ?? null : null;
                  onSelectCuratedModel(chosen);
                }}
                className="w-full px-3 py-2 text-xs bg-[#0F172A] border border-[#334155] rounded-md text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8] cursor-pointer"
              >
                <option value="">-- Pilih Model Populer (Opsional) --</option>
                {getMotorModelsByBrand(motorBrand).map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.displacementCc})
                  </option>
                ))}
              </select>
              {(() => {
                const activeSpec = getMotorModelById(selectedModelId);
                if (!activeSpec) return null;
                return (
                  <div className="p-2.5 rounded-md bg-[#0F172A]/90 border border-[#38BDF8]/30 text-[11px] space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <span className="font-semibold text-[#7DD3FC]">{activeSpec.engineCode}</span>
                      <span className="font-mono text-[#94A3B8]">{activeSpec.yearRange}</span>
                    </div>
                    <p className="text-[#CBD5E1]">
                      Klep: <span className="font-mono text-[#F8FAFC]">{activeSpec.valveClearance}</span>
                    </p>
                    <p className="text-[#CBD5E1]">
                      Oli: <span className="font-mono text-[#F8FAFC]">{activeSpec.oilCapacity}</span> · Busi:{' '}
                      <span className="font-mono text-[#F8FAFC]">{activeSpec.sparkPlugSpec}</span>
                    </p>
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {activeSpec.features.map((feat) => (
                        <span
                          key={feat}
                          className="px-1.5 py-0.5 rounded bg-[#1E293B] border border-[#334155] text-[10px] text-[#E2E8F0]"
                        >
                          {feat}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          <select
            aria-label="Pilih tipe kapasitas mesin"
            value={modelPresets.includes(selectedModelName) ? selectedModelName : ''}
            onChange={(e) => {
              if (e.target.value) {
                onChangeModelName(e.target.value);
                onChangeVehicleMeta({ ...vehicleMeta, confirmed: false });
              }
            }}
            className="w-full px-3 py-2 text-xs bg-[#0F172A] border border-[#334155] rounded-md text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8] cursor-pointer"
          >
            {modelPresets.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={selectedModelName}
            onChange={(e) => {
              onChangeModelName(e.target.value);
              onChangeVehicleMeta({ ...vehicleMeta, confirmed: false });
            }}
            placeholder="Ketik nama/tipe motor sendiri..."
            aria-label="Nama atau tipe motor kustom"
            className="w-full px-3 py-1.5 text-[11px] bg-[#0F172A] border border-[#334155]/80 rounded-md text-[#CBD5E1] placeholder:text-[#64748B] focus:outline-none focus:border-[#38BDF8]"
          />
          <div className="grid grid-cols-3 gap-1.5">
            <input
              type="text"
              value={vehicleMeta.year}
              onChange={(e) =>
                onChangeVehicleMeta({ ...vehicleMeta, year: e.target.value.slice(0, 10), confirmed: false })
              }
              placeholder="Tahun (2022)"
              aria-label="Tahun produksi motor"
              className="px-2 py-1.5 text-[11px] font-mono bg-[#0F172A] border border-[#334155] rounded text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:border-[#38BDF8]"
            />
            <input
              type="text"
              value={vehicleMeta.variant}
              onChange={(e) =>
                onChangeVehicleMeta({ ...vehicleMeta, variant: e.target.value.slice(0, 24), confirmed: false })
              }
              placeholder="Varian (ABS/CBS)"
              aria-label="Varian motor"
              className="px-2 py-1.5 text-[11px] bg-[#0F172A] border border-[#334155] rounded text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:border-[#38BDF8]"
            />
            <button
              type="button"
              onClick={() =>
                onChangeVehicleMeta({ ...vehicleMeta, confirmed: !vehicleMeta.confirmed })
              }
              className={`px-2 py-1.5 text-[11px] font-medium rounded border cursor-pointer transition-colors ${
                vehicleMeta.confirmed
                  ? 'bg-[#10B981]/20 border-[#10B981] text-[#6EE7B7]'
                  : 'bg-[#1E293B] border-[#334155] text-[#CBD5E1] hover:border-[#38BDF8]'
              }`}
            >
              {vehicleMeta.confirmed ? 'Terkunci' : 'Konfirmasi'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <label className="space-y-1">
            <span className="text-[11px] text-[#94A3B8] block">Odometer (km)</span>
            <input
              type="number"
              min={0}
              step={500}
              value={odometerKm}
              onChange={(e) => onChangeOdometerKm(Math.max(0, Number(e.target.value) || 0))}
              className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums bg-[#0F172A] border border-[#334155] rounded-md text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[11px] text-[#94A3B8] block">Usia Oli (km)</span>
            <input
              type="number"
              min={0}
              step={250}
              value={oilAgeKm}
              onChange={(e) => onChangeOilAgeKm(Math.max(0, Number(e.target.value) || 0))}
              className={`w-full px-2.5 py-1.5 text-xs font-mono tabular-nums bg-[#0F172A] border rounded-md text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8] ${
                oilAgeKm >= 3000 ? 'border-[#EF4444]' : 'border-[#334155]'
              }`}
            />
          </label>
        </div>
          </div>
        )}
      </section>

      {/* Mechanic Mode Only: Quantitative Measurement Panel */}
      {isMechanic && (
        <section className="rounded-md bg-[#1E293B]/65 border border-[#334155] overflow-hidden">
          <button
            type="button"
            onClick={() => setShowMeasureForm((v) => !v)}
            className="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold text-[#38BDF8] cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5">
              <Gauge className="w-3.5 h-3.5" />
              Data Ukur Bengkel (Opsional)
              {filledMeasurementCount > 0 && (
                <span className="font-mono text-[11px] text-[#FCD34D]">
                  · {filledMeasurementCount} terisi
                </span>
              )}
            </span>
            {showMeasureForm ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {showMeasureForm && (
            <div className="px-3 pb-3 pt-1 space-y-2 border-t border-[#334155]/70">
              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-0.5">
                  <span className="text-[10px] text-[#94A3B8]">Aki Istirahat (V)</span>
                  <input
                    type="number"
                    step="0.1"
                    placeholder="cth: 12.5"
                    value={mechanicMeasurements.batteryRestV ?? ''}
                    onChange={(e) => updateMeasurement('batteryRestV', e.target.value)}
                    className="w-full px-2 py-1 text-[11px] font-mono tabular-nums bg-[#0F172A] border border-[#334155] rounded text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
                  />
                </label>
                <label className="space-y-0.5">
                  <span className="text-[10px] text-[#94A3B8]">Pengisian Kiprok (V)</span>
                  <input
                    type="number"
                    step="0.1"
                    placeholder="cth: 14.0"
                    value={mechanicMeasurements.chargingV ?? ''}
                    onChange={(e) => updateMeasurement('chargingV', e.target.value)}
                    className="w-full px-2 py-1 text-[11px] font-mono tabular-nums bg-[#0F172A] border border-[#334155] rounded text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
                  />
                </label>
                <label className="space-y-0.5">
                  <span className="text-[10px] text-[#94A3B8]">Fuel Pump (PSI)</span>
                  <input
                    type="number"
                    step="1"
                    placeholder="cth: 42"
                    value={mechanicMeasurements.fuelPressurePsi ?? ''}
                    onChange={(e) => updateMeasurement('fuelPressurePsi', e.target.value)}
                    className="w-full px-2 py-1 text-[11px] font-mono tabular-nums bg-[#0F172A] border border-[#334155] rounded text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
                  />
                </label>
                <label className="space-y-0.5">
                  <span className="text-[10px] text-[#94A3B8]">Kompresi (PSI)</span>
                  <input
                    type="number"
                    step="5"
                    placeholder="cth: 140"
                    value={mechanicMeasurements.compressionPsi ?? ''}
                    onChange={(e) => updateMeasurement('compressionPsi', e.target.value)}
                    className="w-full px-2 py-1 text-[11px] font-mono tabular-nums bg-[#0F172A] border border-[#334155] rounded text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
                  />
                </label>
                <label className="space-y-0.5">
                  <span className="text-[10px] text-[#94A3B8]">Koil Primer (Ω)</span>
                  <input
                    type="number"
                    step="0.1"
                    placeholder="cth: 2.1"
                    value={mechanicMeasurements.coilPrimaryOhm ?? ''}
                    onChange={(e) => updateMeasurement('coilPrimaryOhm', e.target.value)}
                    className="w-full px-2 py-1 text-[11px] font-mono tabular-nums bg-[#0F172A] border border-[#334155] rounded text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
                  />
                </label>
                <label className="space-y-0.5">
                  <span className="text-[10px] text-[#94A3B8]">Koil Sekunder (kΩ)</span>
                  <input
                    type="number"
                    step="0.5"
                    placeholder="cth: 10.5"
                    value={mechanicMeasurements.coilSecondaryKohm ?? ''}
                    onChange={(e) => updateMeasurement('coilSecondaryKohm', e.target.value)}
                    className="w-full px-2 py-1 text-[11px] font-mono tabular-nums bg-[#0F172A] border border-[#334155] rounded text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
                  />
                </label>
              </div>
              <input
                type="text"
                placeholder="Catatan Scanner / Live Data (cth: TPS 0.5V)"
                value={mechanicMeasurements.dtcScanner ?? ''}
                onChange={(e) => updateMeasurement('dtcScanner', e.target.value)}
                className="w-full px-2 py-1 text-[11px] font-mono bg-[#0F172A] border border-[#334155] rounded text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
              />
            </div>
          )}
        </section>
      )}

      {/* Step 2: 4 Metode Diagnosa + Kondisi Saat Kejadian */}
      <section className="space-y-3 pt-3 border-t border-[#334155]/70">
        <button
          type="button"
          onClick={() => toggleSection('symptoms')}
          aria-expanded={openSections.symptoms}
          className="w-full flex items-center justify-between gap-2 text-left cursor-pointer group"
        >
          <h3 className="text-xs font-semibold text-[#94A3B8] group-hover:text-[#F8FAFC] transition-colors">
            2. Input Keluhan & Gejala
          </h3>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[10px] font-mono text-[#7DD3FC]">
              {selectedSymptoms.length + selectedSensory.length} dipilih
            </span>
            {openSections.symptoms ? (
              <ChevronUp className="w-3.5 h-3.5 text-[#94A3B8]" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-[#94A3B8]" />
            )}
          </div>
        </button>

        {openSections.symptoms && (
        <div className="space-y-3">
        <div className="space-y-2">
          <div className="grid grid-cols-4 gap-0.5 p-0.5 bg-[#1E293B] border border-[#334155] rounded-md">
            {(
              [
                { id: 'symptoms', label: 'Gejala' },
                { id: 'sensory', label: 'Bunyi/Asap' },
                { id: 'mil', label: 'MIL/OBD2' },
                { id: 'ai', label: 'Suara/Foto' },
              ] as { id: DiagInputMode; label: string }[]
            ).map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setInputMode(mode.id)}
                className={`px-1.5 py-1.5 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  inputMode === mode.id
                    ? 'bg-[#38BDF8] text-[#0F172A] font-semibold'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>
        </div>

        {/* Kondisi Saat Kejadian */}
        <div className="space-y-1.5">
          <span className="text-[10px] font-mono text-[#94A3B8]">
            KONDISI SAAT KERUSAKAN TERJADI (opsional)
          </span>
          <div className="flex flex-wrap gap-1">
            {OCCURRENCE_OPTIONS.map((cond) => {
              const active = occurrenceConditions.includes(cond);
              return (
                <button
                  key={cond}
                  type="button"
                  onClick={() => onToggleCondition(cond)}
                  className={`px-2 py-0.5 text-[10px] rounded border cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#7DD3FC]'
                      : 'bg-[#0F172A] border-[#334155] text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  {cond}
                </button>
              );
            })}
          </div>
        </div>

        {/* Mode 1: Gejala Terkategori */}
        {inputMode === 'symptoms' && (
          <div className="space-y-2.5">
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
              {SYMPTOM_CATS.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSymptomCat(cat.id)}
                  className={`px-2 py-1 text-[11px] rounded border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    symptomCat === cat.id
                      ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8] font-medium'
                      : 'bg-[#0F172A] border-[#334155] text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={symptomSearch}
                onChange={(e) => setSymptomSearch(e.target.value)}
                placeholder="Cari gejala (gredek, nembak, aki, banjir, hujan)..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#0F172A] border border-[#334155] rounded-md text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:border-[#38BDF8]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-60 overflow-y-auto pr-0.5">
              {filteredSymptoms.map((sym) => {
                const active = selectedSymptoms.includes(sym.id);
                return (
                  <button
                    key={sym.id}
                    type="button"
                    onClick={() => {
                      onToggleSymptom(sym.id);
                      setTreeIdx(0);
                    }}
                    className={`text-left px-2.5 py-2 rounded-md border text-xs transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#F59E0B]/15 border-[#F59E0B] text-[#F8FAFC]'
                        : 'bg-[#1E293B]/50 border-[#334155] text-[#CBD5E1] hover:border-[#64748B]'
                    }`}
                  >
                    <div className="font-medium leading-snug">{sym.label}</div>
                    <div className="text-[10px] text-[#94A3B8] mt-0.5 line-clamp-1">
                      {sym.description}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Mode 2: Diagnosa Indera */}
        {inputMode === 'sensory' && (
          <div className="space-y-3">
            {SENSORY_GROUPS.map((grp) => {
              const items = SENSORY_INDICATORS.filter((i) => i.group === grp.id);
              return (
                <div key={grp.id} className="space-y-1.5">
                  <p className="text-[11px] font-semibold text-[#CBD5E1]">{grp.title}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {items.map((ind) => {
                      const active = selectedSensory.includes(ind.id);
                      const borderActive =
                        ind.status === 'CRITICAL'
                          ? 'bg-[#EF4444]/15 border-[#EF4444] text-[#F8FAFC]'
                          : ind.status === 'NORMAL'
                          ? 'bg-[#10B981]/15 border-[#10B981] text-[#F8FAFC]'
                          : 'bg-[#F59E0B]/15 border-[#F59E0B] text-[#F8FAFC]';
                      return (
                        <button
                          key={ind.id}
                          type="button"
                          onClick={() => {
                            onToggleSensory(ind.id);
                            setTreeIdx(0);
                          }}
                          className={`text-left px-2.5 py-2 rounded-md border text-[11px] transition-colors cursor-pointer ${
                            active
                              ? borderActive
                              : 'bg-[#1E293B]/50 border-[#334155] text-[#CBD5E1] hover:border-[#64748B]'
                          }`}
                        >
                          <span className="font-medium leading-snug block">{ind.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {activeSensoryItems.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-[#334155]/70">
                {activeSensoryItems.map((item) => (
                  <div
                    key={item.id}
                    className="p-2.5 rounded-md bg-[#1E293B]/80 border border-[#334155] space-y-1 text-[11px]"
                  >
                    <p
                      className={`font-semibold ${
                        item.status === 'CRITICAL'
                          ? 'text-[#FCA5A5]'
                          : item.status === 'NORMAL'
                          ? 'text-[#6EE7B7]'
                          : 'text-[#FDE68A]'
                      }`}
                    >
                      {item.label}
                    </p>
                    <p className="text-[#CBD5E1] leading-relaxed">{item.analysis}</p>
                    <p className="text-[#94A3B8]">
                      <span className="text-[#38BDF8] font-medium">Saran:</span> {item.repairAdvice}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Mode 3: Universal MIL / OBD2 Decoder */}
        {inputMode === 'mil' && (
          <div className="space-y-3">
            {motorCategory === 'karburator' ? (
              <p className="text-xs text-[#F59E0B] p-3 rounded-md bg-[#F59E0B]/10 border border-[#F59E0B]/40">
                Motor karburator tidak dilengkapi lampu MIL / ECU injeksi. Gunakan mode Gejala, Bunyi/Asap, atau Suara/Foto.
              </p>
            ) : (
              <>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={milInput}
                    onChange={(e) => {
                      onChangeMilInput(e.target.value);
                      setBlinkLong(0);
                      setBlinkShort(0);
                    }}
                    placeholder="Contoh: 12, 21, 52, atau P0130"
                    className="flex-1 px-3 py-2 text-xs font-mono bg-[#0F172A] border border-[#334155] rounded-md text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:border-[#38BDF8]"
                  />
                  {milInput && (
                    <button
                      type="button"
                      onClick={() => {
                        onChangeMilInput('');
                        setBlinkLong(0);
                        setBlinkShort(0);
                      }}
                      className="px-2.5 py-2 text-xs text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
                    >
                      Reset
                    </button>
                  )}
                </div>

                <div className="p-3 rounded-md bg-[#1E293B]/60 border border-[#334155] space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#CBD5E1] font-medium">
                      Hitung Kedipan Lampu Langsung
                    </span>
                    <span className="font-mono text-[#38BDF8] tabular-nums">
                      Total: {blinkLong * 10 + blinkShort}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => applyBlinkCount(blinkLong + 1, blinkShort)}
                      className="px-2.5 py-2 text-xs font-mono bg-[#0F172A] border border-[#334155] hover:border-[#F59E0B] text-[#FDE68A] rounded cursor-pointer"
                    >
                      +10 Panjang ({blinkLong})
                    </button>
                    <button
                      type="button"
                      onClick={() => applyBlinkCount(blinkLong, blinkShort + 1)}
                      className="px-2.5 py-2 text-xs font-mono bg-[#0F172A] border border-[#334155] hover:border-[#38BDF8] text-[#7DD3FC] rounded cursor-pointer"
                    >
                      +1 Pendek ({blinkShort})
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {quickMilChips.map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => {
                        onChangeMilInput(code);
                        const num = Number(code);
                        setBlinkLong(Math.floor(num / 10));
                        setBlinkShort(num % 10);
                      }}
                      className={`px-2 py-1 text-[11px] font-mono rounded border cursor-pointer ${
                        trimmedMil === code
                          ? 'bg-[#EF4444]/20 border-[#EF4444] text-[#FCA5A5]'
                          : 'bg-[#0F172A] border-[#334155] text-[#CBD5E1] hover:border-[#64748B]'
                      }`}
                    >
                      {code}
                    </button>
                  ))}
                </div>

                {matchedMils.length > 0 && (
                  <div className="space-y-2">
                    {matchedMils.map((item) => (
                      <button
                        key={`${item.brand}-${item.code}`}
                        type="button"
                        onClick={() => onFocusComponent(item.componentId)}
                        className="w-full text-left p-3 rounded-md bg-[#1E293B] border border-[#EF4444]/60 hover:border-[#38BDF8] transition-colors cursor-pointer space-y-1"
                      >
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-mono font-semibold text-[#FCA5A5]">
                            {item.systemTag} · {item.code} ({item.obd2})
                          </span>
                          <span className="text-[#38BDF8]">Sorot →</span>
                        </div>
                        <p className="text-xs font-semibold text-[#F8FAFC]">{item.title}</p>
                        <p className="text-[11px] text-[#94A3B8]">{item.cause}</p>
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* Mode 4: Keluhan Bebas, Input Suara, Foto/Video & Persetujuan Privasi */}
        {inputMode === 'ai' && (
          <div className="space-y-2.5">
            <textarea
              rows={3}
              value={freeText}
              onChange={(e) => setFreeText(e.target.value)}
              placeholder="Ketik atau tekan tombol suara untuk menceritakan keluhan motor Anda..."
              className="w-full px-3 py-2 text-xs bg-[#0F172A] border border-[#334155] rounded-md text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:border-[#38BDF8] resize-none"
            />

            <input
              ref={mediaInputRef}
              type="file"
              accept="image/*,video/*"
              onChange={handleMediaSelect}
              className="hidden"
            />

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={toggleVoiceInput}
                className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium rounded border cursor-pointer transition-colors ${
                  listening
                    ? 'bg-[#EF4444]/20 border-[#EF4444] text-[#FCA5A5]'
                    : 'bg-[#1E293B] border-[#334155] text-[#CBD5E1] hover:border-[#38BDF8]'
                }`}
              >
                {listening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                {listening ? 'Hentikan Suara' : 'Ceritakan (Suara)'}
              </button>
              <button
                type="button"
                onClick={() => mediaInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium bg-[#1E293B] border border-[#334155] text-[#CBD5E1] hover:border-[#38BDF8] rounded cursor-pointer transition-colors"
              >
                <Camera className="w-3.5 h-3.5" />
                <Video className="w-3.5 h-3.5" />
                Foto / Video
              </button>
            </div>

            {voiceError && <p className="text-[11px] text-[#FCA5A5]">{voiceError}</p>}
            {mediaError && <p className="text-[11px] text-[#FCA5A5]">{mediaError}</p>}

            {media && (
              <div className="relative p-2 rounded-md bg-[#1E293B] border border-[#334155] flex items-center gap-2.5">
                {media.kind === 'image' ? (
                  <img
                    src={media.previewUrl}
                    alt="Lampiran foto keluhan"
                    className="w-12 h-12 rounded object-cover shrink-0"
                  />
                ) : (
                  <video
                    src={media.previewUrl}
                    className="w-16 h-12 rounded object-cover bg-black shrink-0"
                    muted
                    controls
                  />
                )}
                <div className="min-w-0 flex-1 text-[11px]">
                  <p className="text-[#F8FAFC] truncate font-medium">{media.fileName}</p>
                  <p className="text-[#94A3B8] font-mono">
                    {media.kind === 'image' ? 'Foto' : 'Klip video (catatan)'} ·{' '}
                    {(media.sizeBytes / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (media.kind === 'video') URL.revokeObjectURL(media.previewUrl);
                    setMedia(null);
                  }}
                  aria-label="Hapus lampiran"
                  className="p-1 text-[#94A3B8] hover:text-[#FCA5A5] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Privacy Consent Toggle */}
            <label className="flex items-start gap-2 p-2.5 rounded-md bg-[#0F172A] border border-[#334155] text-[11px] text-[#CBD5E1] cursor-pointer">
              <input
                type="checkbox"
                checked={privacyConsent}
                onChange={(e) => onChangePrivacyConsent(e.target.checked)}
                className="mt-0.5 accent-[#38BDF8] cursor-pointer"
              />
              <span className="leading-snug inline-flex items-start gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-[#10B981] shrink-0 mt-0.5" />
                <span>
                  Saya menyetujui teks keluhan, suara, atau foto komponen yang saya unggah diproses untuk analisa diagnosa (tidak dibagikan ke publik).
                </span>
              </span>
            </label>

            <button
              type="button"
              disabled={aiLoading || (!freeText.trim() && !media)}
              onClick={handleAnalyzeFreeText}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold bg-[#38BDF8] text-[#0F172A] rounded-md hover:bg-[#7DD3FC] disabled:opacity-50 cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
              {aiLoading
                ? 'Menganalisa...'
                : media?.kind === 'image'
                ? 'Kirim Foto ke AI Mekanik'
                : 'Analisa Keluhan dengan AI'}
            </button>
            {aiError && <p className="text-xs text-[#FCA5A5]">{aiError}</p>}
            {aiSummary && (
              <div className="p-3 rounded-md bg-[#1E293B] border border-[#38BDF8]/50 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#38BDF8]">
                    Interpretasi & Ringkasan AI
                  </span>
                  <span className="font-mono text-[#F59E0B]">
                    Urgensi: {aiSummary.urgency}
                  </span>
                </div>
                <p className="text-[#F8FAFC] leading-relaxed">{aiSummary.summary}</p>
                <p className="text-[11px] text-[#94A3B8]">
                  Cek pertama: {aiSummary.firstCheckTip}
                </p>

                {aiSummary.interpretation && (
                  <div className="pt-2 border-t border-[#334155] grid grid-cols-2 gap-1.5 text-[10px] font-mono">
                    <div className="text-[#94A3B8]">
                      Status mesin:{' '}
                      <span className="text-[#CBD5E1]">{aiSummary.interpretation.vehicle_state}</span>
                    </div>
                    <div className="text-[#94A3B8]">
                      Durasi:{' '}
                      <span className="text-[#CBD5E1]">{aiSummary.interpretation.duration}</span>
                    </div>
                  </div>
                )}

                {aiSummary.unresolvedQuestions && aiSummary.unresolvedQuestions.length > 0 && (
                  <div className="pt-2 border-t border-[#334155] space-y-1 text-[11px]">
                    <p className="font-semibold text-[#FCD34D]">Perlu dipastikan lagi:</p>
                    {aiSummary.unresolvedQuestions.map((q) => (
                      <p key={q} className="text-[#CBD5E1] leading-snug">
                        ? {q}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
        </div>
        )}
      </section>

      {/* Step 3: Dynamic AI Follow-up Interview + Ya / Tidak / Tidak tahu */}
      <section className="space-y-2.5 pt-3 border-t border-[#334155]/70">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => toggleSection('questions')}
            aria-expanded={openSections.questions}
            className="inline-flex items-center gap-1.5 text-left cursor-pointer group"
          >
            <h3 className="text-xs font-semibold text-[#94A3B8] group-hover:text-[#F8FAFC] transition-colors">
              3. Wawancara Diagnosa ({answeredCount}/{combinedQuestions.length})
            </h3>
            {openSections.questions ? (
              <ChevronUp className="w-3.5 h-3.5 text-[#94A3B8]" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-[#94A3B8]" />
            )}
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={qLoading}
              onClick={handleGenerateFollowupQuestions}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-[#38BDF8] hover:text-[#7DD3FC] disabled:opacity-50 cursor-pointer"
            >
              <Sparkles className="w-3 h-3" />
              {qLoading ? 'Membuat...' : 'Tanya Lanjutan AI'}
            </button>
            {answeredCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  onResetAnswers();
                  setTreeIdx(0);
                }}
                className="inline-flex items-center gap-1 text-[11px] text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        {openSections.questions && (
          <div className="space-y-2.5">
        {qError && <p className="text-[11px] text-[#FCA5A5]">{qError}</p>}

        {combinedQuestions.length > 0 && activeStep ? (
          <>
            <div className="flex gap-1">
              {combinedQuestions.map((q, idx) => {
                const ans = answers[q.id];
                const isCurrent = idx === safeTreeIdx;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setTreeIdx(idx)}
                    aria-label={`Pertanyaan ${idx + 1}`}
                    className={`h-1.5 flex-1 rounded-full transition-colors cursor-pointer ${
                      ans === 'yes'
                        ? 'bg-[#10B981]'
                        : ans === 'no'
                        ? 'bg-[#EF4444]'
                        : ans === 'unknown'
                        ? 'bg-[#F59E0B]'
                        : isCurrent
                        ? 'bg-[#38BDF8]'
                        : 'bg-[#334155]'
                    }`}
                  />
                );
              })}
            </div>

            <div className="p-3.5 rounded-md bg-[#1E293B]/75 border border-[#334155] space-y-2.5">
              <div className="flex items-center justify-between text-[11px] font-mono text-[#94A3B8]">
                <span>
                  Pertanyaan {safeTreeIdx + 1}/{combinedQuestions.length}
                  {activeStep.isDynamic && (
                    <span className="text-[#38BDF8] ml-1.5">· AI</span>
                  )}
                </span>
                {safeTreeIdx > 0 && (
                  <button
                    type="button"
                    onClick={() => setTreeIdx(safeTreeIdx - 1)}
                    className="inline-flex items-center gap-0.5 text-[#CBD5E1] hover:text-[#38BDF8] cursor-pointer"
                  >
                    <ChevronLeft className="w-3 h-3" /> Kembali
                  </button>
                )}
              </div>
              <p className="text-xs font-semibold text-[#F8FAFC] leading-relaxed">
                {activeStep.question}
              </p>
              <p className="text-[11px] text-[#94A3B8]">{activeStep.detail}</p>

              <div className="grid grid-cols-3 gap-1.5 pt-0.5">
                <button
                  type="button"
                  onClick={() => handleAnswerWizard('yes')}
                  className={`px-2 py-2 text-xs font-semibold rounded border transition-colors cursor-pointer ${
                    answers[activeStep.id] === 'yes'
                      ? 'bg-[#10B981]/25 border-[#10B981] text-[#34D399]'
                      : 'bg-[#0F172A] border-[#334155] text-[#F8FAFC] hover:border-[#10B981]'
                  }`}
                >
                  Ya
                </button>
                <button
                  type="button"
                  onClick={() => handleAnswerWizard('no')}
                  className={`px-2 py-2 text-xs font-semibold rounded border transition-colors cursor-pointer ${
                    answers[activeStep.id] === 'no'
                      ? 'bg-[#EF4444]/25 border-[#EF4444] text-[#FCA5A5]'
                      : 'bg-[#0F172A] border-[#334155] text-[#F8FAFC] hover:border-[#EF4444]'
                  }`}
                >
                  Tidak
                </button>
                <button
                  type="button"
                  onClick={() => handleAnswerWizard('unknown')}
                  className={`px-2 py-2 text-xs font-semibold rounded border transition-colors cursor-pointer ${
                    answers[activeStep.id] === 'unknown'
                      ? 'bg-[#F59E0B]/25 border-[#F59E0B] text-[#FCD34D]'
                      : 'bg-[#0F172A] border-[#334155] text-[#CBD5E1] hover:border-[#F59E0B]'
                  }`}
                >
                  Tidak tahu
                </button>
              </div>

              {answers[activeStep.id] && (
                <p className="text-[11px] text-[#CBD5E1] pt-2 border-t border-[#334155]/70">
                  <span className="font-semibold text-[#38BDF8]">Catatan:</span>{' '}
                  {answers[activeStep.id] === 'yes'
                    ? activeStep.yesNote
                    : answers[activeStep.id] === 'no'
                    ? activeStep.noNote
                    : 'Ditandai belum diketahui. Tidak dipaksa sebagai bukti kerusakan.'}
                </p>
              )}
            </div>
          </>
        ) : (
          <p className="text-[11px] text-[#94A3B8]">
            Pilih gejala atau tekan <strong className="text-[#38BDF8]">Tanya Lanjutan AI</strong> agar sistem menyusun pertanyaan dinamis yang relevan.
          </p>
        )}
          </div>
        )}
      </section>

      {/* Hasil Kandidat Komponen */}
      <section className="space-y-2.5 pt-3 border-t border-[#334155]/70">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => toggleSection('results')}
            aria-expanded={openSections.results}
            className="inline-flex items-center gap-1.5 text-left cursor-pointer group"
          >
            <h3 className="text-xs font-semibold text-[#F8FAFC] group-hover:text-[#38BDF8] transition-colors">
              {isMechanic ? 'Diagnosis Diferensial' : 'Kemungkinan Penyebab Utama'} ({candidates.length})
            </h3>
            {openSections.results ? (
              <ChevronUp className="w-3.5 h-3.5 text-[#94A3B8]" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-[#94A3B8]" />
            )}
          </button>
          {candidates.length > 0 && (
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => onOpenChecklist()}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#6EE7B7] hover:text-[#A7F3D0] cursor-pointer"
              >
                <ClipboardCheck className="w-3 h-3" /> Checklist
              </button>
              <button
                type="button"
                onClick={onOpenReport}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#CBD5E1] hover:text-[#F8FAFC] cursor-pointer"
              >
                <FileText className="w-3 h-3" /> Laporan
              </button>
              <button
                type="button"
                onClick={onAskAiForDiagnosis}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#38BDF8] hover:text-[#7DD3FC] cursor-pointer"
              >
                AI <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>

        {openSections.results && (
          <div className="space-y-2.5">

        {candidates.length === 0 ? (
          <p className="text-xs text-[#94A3B8] py-2">
            Masukkan gejala, indikator bunyi/asap/busi, kode MIL, atau keluhan suara/foto untuk melihat analisis kemungkinan penyebab.
          </p>
        ) : (
          <div className="space-y-2">
            {candidates.map((cand) => {
              const comp = getComponentById(cand.componentId);
              if (!comp) return null;
              const isStrong = cand.likelihood === 'STRONG';
              const isMed = cand.likelihood === 'MEDIUM';
              const isUndet = cand.likelihood === 'UNDETERMINED';
              const expanded = expandedCandId === cand.componentId;
              return (
                <div
                  key={cand.componentId}
                  className="rounded-md bg-[#1E293B] border border-[#334155] hover:border-[#475569] transition-colors overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => onFocusComponent(cand.componentId)}
                    className="w-full text-left p-3 cursor-pointer space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#F8FAFC] flex items-center gap-1.5">
                        {isStrong ? (
                          <XCircle className="w-3.5 h-3.5 text-[#EF4444] shrink-0" />
                        ) : isMed ? (
                          <AlertTriangle className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" />
                        ) : isUndet ? (
                          <HelpCircle className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
                        )}
                        {comp.name}
                      </span>
                      <span className={`text-[11px] font-mono shrink-0 ${LIKELIHOOD_COLOR[cand.likelihood]}`}>
                        {LIKELIHOOD_LABEL[cand.likelihood]}
                      </span>
                    </div>

                    <p className="text-[11px] text-[#94A3B8] leading-relaxed">
                      {cand.reason}
                    </p>

                    {(cand.evidenceFor.length > 0 || cand.evidenceAgainst.length > 0) && (
                      <div className="pt-1 space-y-0.5 text-[10px]">
                        {cand.evidenceFor.slice(0, isMechanic ? 3 : 2).map((ev) => (
                          <p key={ev} className="text-[#FCA5A5]/90 leading-snug">
                            + Pendukung: {ev}
                          </p>
                        ))}
                        {cand.evidenceAgainst.slice(0, isMechanic ? 3 : 1).map((ev) => (
                          <p key={ev} className="text-[#6EE7B7]/90 leading-snug">
                            − Penyanggah: {ev}
                          </p>
                        ))}
                      </div>
                    )}
                  </button>

                  <div className="border-t border-[#334155]/70 px-3 py-1.5 bg-[#0F172A]/40 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedCandId(expanded ? null : cand.componentId)
                      }
                      className="inline-flex items-center gap-1 text-[11px] text-[#38BDF8] hover:text-[#7DD3FC] cursor-pointer"
                    >
                      <Wrench className="w-3 h-3" />{' '}
                      {isMechanic ? 'Parameter uji' : 'Cara cek cepat'}
                      {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenChecklist(cand.componentId)}
                      className="inline-flex items-center gap-1 text-[11px] text-[#6EE7B7] hover:text-[#A7F3D0] cursor-pointer"
                    >
                      <ClipboardCheck className="w-3 h-3" /> Checklist
                    </button>
                  </div>

                  {expanded && (
                    <div className="px-3 pb-2.5 pt-1.5 bg-[#0F172A]/40 space-y-1.5 text-[11px] text-[#CBD5E1] leading-relaxed border-t border-[#334155]/40">
                      <p>
                        <span className="text-[#94A3B8]">Pemeriksaan:</span> {comp.quickCheck}
                      </p>
                      {isMechanic ? (
                        <>
                          <p>
                            <span className="text-[#94A3B8]">Acuan umum:</span>{' '}
                            <span className="font-mono text-[#38BDF8]">{comp.serviceLimit}</span>
                          </p>
                          <p>
                            <span className="text-[#94A3B8]">Torsi umum:</span>{' '}
                            <span className="font-mono">{comp.torqueSpec}</span>
                          </p>
                        </>
                      ) : (
                        <p>
                          <span className="text-[#94A3B8]">Catatan aman:</span> {comp.safetyNote}
                        </p>
                      )}
                      <p className="text-[10px] text-[#94A3B8] inline-flex items-start gap-1">
                        <Info className="w-3 h-3 shrink-0 mt-0.5 text-[#38BDF8]" />
                        <span>Acuan umum. Cocokkan manual servis sesuai varian motor.</span>
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
          </div>
        )}
      </section>

      {savedSessions.length > 0 && (
        <section className="space-y-2 pt-3 border-t border-[#334155]/70">
          <h3 className="text-xs font-semibold text-[#94A3B8] inline-flex items-center gap-1.5">
            <History className="w-3.5 h-3.5" /> Riwayat Tersimpan (Lokal)
          </h3>
          <div className="space-y-1.5">
            {savedSessions.slice(0, 3).map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between text-[11px] px-2.5 py-2 rounded bg-[#0F172A]/70 border border-[#334155]/60"
              >
                <div className="min-w-0">
                  <p className="text-[#CBD5E1] font-medium truncate">
                    {s.motorName} · {s.topComponent}
                  </p>
                  <p className="text-[#64748B] truncate">
                    {s.symptoms.join(', ') || 'Cek MIL'}
                  </p>
                </div>
                <span className="font-mono text-[#64748B] shrink-0 ml-2">
                  {s.date}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {cloudSlot}
    </div>
  );
}
