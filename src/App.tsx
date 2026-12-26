import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import {
  MIL_CODES,
  MOTOR_PROFILES,
  SENSORY_INDICATORS,
  SYMPTOM_OPTIONS,
  TROUBLESHOOTING_STEPS,
  getComponentById,
} from './data/motorData.ts';
import {
  AnswerValue,
  AppSection,
  AudienceMode,
  ChatMessage,
  ComplaintMedia,
  DiagnosisCandidate,
  DiagnosisFeedbackRecord,
  DiagnosisRunRecord,
  DynamicFollowupQuestion,
  FeedbackRating,
  HealthStatus,
  LikelihoodTier,
  MechanicContextPayload,
  MechanicMeasurements,
  MilCode,
  MotorBrand,
  MotorCategory,
  SafetyAssessment,
  SavedSession,
  VehicleFamilyId,
  VehicleMeta,
  VisualAction,
  VisualMode,
} from './types/motolens.ts';
import {
  getDefaultFamilyForCategory,
  getVehicleFamilyById,
} from './data/vehicleFamilies.ts';
import { retrieveKnowledgeChunks } from './data/knowledgeBase.ts';
import {
  evaluateMechanicMeasurements,
  evaluateSafety,
  mergeSafety,
} from './lib/safetyEngine.ts';
import { TopBar } from './components/TopBar.tsx';
import { BikeProfileBar } from './components/BikeProfileBar.tsx';
import { Home, Wrench, BookOpen, Columns2, Cpu, Eye, ClipboardList } from 'lucide-react';
const MotorcycleCanvas = lazy(() =>
  import('./components/MotorcycleCanvas.tsx').then((m) => ({ default: m.MotorcycleCanvas }))
);
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';

const DashboardView = lazy(() =>
  import('./components/DashboardView.tsx').then((m) => ({ default: m.DashboardView }))
);
const DiagnosticPanel = lazy(() =>
  import('./components/DiagnosticPanel.tsx').then((m) => ({ default: m.DiagnosticPanel }))
);
const MechanicChat = lazy(() =>
  import('./components/MechanicChat.tsx').then((m) => ({ default: m.MechanicChat }))
);
const ComparisonSplitView = lazy(() =>
  import('./components/ComparisonSplitView.tsx').then((m) => ({ default: m.ComparisonSplitView }))
);
const KnowledgeHubView = lazy(() =>
  import('./components/KnowledgeHubView.tsx').then((m) => ({ default: m.KnowledgeHubView }))
);
const MilReferenceView = lazy(() =>
  import('./components/MilReferenceView.tsx').then((m) => ({ default: m.MilReferenceView }))
);
const WorkshopReportModal = lazy(() =>
  import('./components/WorkshopReportModal.tsx').then((m) => ({ default: m.WorkshopReportModal }))
);
const RepairChecklistModal = lazy(() =>
  import('./components/RepairChecklistModal.tsx').then((m) => ({ default: m.RepairChecklistModal }))
);
import { OfflineIndicator } from './components/OfflineIndicator.tsx';
import { PWAInstallBanner } from './components/PWAInstallBanner.tsx';
import { CloudGarageBar } from './components/CloudGarageBar.tsx';
import { auth, googleProvider } from './lib/firebase.ts';
import {
  type CloudDiagnosticSession,
  deleteCloudSession,
  ensureUserProfile,
  listCloudDiagnosisRuns,
  listCloudFeedback,
  listCloudSessions,
  saveCloudDiagnosisRun,
  saveCloudFeedback,
  saveCloudSession,
} from './lib/cloudSync.ts';

const STORAGE_KEY = 'motolens_saved_sessions_v1';
const RUNS_STORAGE_KEY = 'motolens_diagnosis_runs_v1';
const FEEDBACK_STORAGE_KEY = 'motolens_feedback_v1';

interface AiOverrideEntry {
  status: 'CRITICAL' | 'WARNING';
  likelihood?: LikelihoodTier;
  reason: string;
  evidenceFor?: string[];
  evidenceAgainst?: string[];
  checks?: string[];
}

function formatNow() {
  const d = new Date();
  return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
}

const INITIAL_CHAT: ChatMessage[] = [
  {
    id: 'welcome-1',
    role: 'assistant',
    text: 'Selamat datang di MotoLens AI. Pilih mode Pemilik atau Mekanik, lalu masukkan gejala, indikator bunyi/asap/busi, atau klik komponen pada gambar motor. AI akan menganalisis kemungkinan beserta bukti pendukungnya tanpa memvonis pasti sebelum ada pemeriksaan fisik.',
    timestamp: formatNow(),
  },
];

export default function App() {
  const [activeSection, setActiveSection] = useState<AppSection>('workspace');
  const [drawerTab, setDrawerTab] = useState<'diagnose' | 'chat'>('diagnose');

  // Experience Mode (Owner vs Mechanic)
  const [audienceMode, setAudienceMode] = useState<AudienceMode>('owner');
  const [mechanicMeasurements, setMechanicMeasurements] = useState<MechanicMeasurements>({});

  // Motorcycle & diagnostic state
  const [motorBrand, setMotorBrand] = useState<MotorBrand>('universal');
  const [motorCategory, setMotorCategory] = useState<MotorCategory>('matic_injeksi');
  const [vehicleFamilyId, setVehicleFamilyId] = useState<VehicleFamilyId>('skutik_injeksi_150_160');
  const [selectedModelId, setSelectedModelId] = useState<string | null>(null);
  const [selectedModelName, setSelectedModelName] = useState('Matik Injeksi 125–150cc (Radiator)');
  const [vehicleMeta, setVehicleMeta] = useState<VehicleMeta>({
    year: '',
    variant: '',
    market: 'Indonesia',
    confirmed: false,
  });
  const [odometerKm, setOdometerKm] = useState(14500);
  const [oilAgeKm, setOilAgeKm] = useState(3200);
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>(['brebet_atas']);
  const [selectedSensory, setSelectedSensory] = useState<string[]>([]);
  const [occurrenceConditions, setOccurrenceConditions] = useState<string[]>([]);
  const [milInput, setMilInput] = useState('');
  const [answers, setAnswers] = useState<Record<string, AnswerValue>>({});
  const [dynamicQuestions, setDynamicQuestions] = useState<DynamicFollowupQuestion[]>([]);
  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [aiOverrides, setAiOverrides] = useState<Record<string, AiOverrideEntry>>({});
  const [aiSafetyOverride, setAiSafetyOverride] = useState<SafetyAssessment | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [checklistOpen, setChecklistOpen] = useState(false);
  const [checklistCompId, setChecklistCompId] = useState<string | null>(null);

  // Visualization state
  const [viewMode, setViewMode] = useState<VisualMode>('X_RAY');
  const [mobileWorkspacePane, setMobileWorkspacePane] = useState<'visual' | 'diagnose'>('visual');
  const [faultSimulation, setFaultSimulation] = useState(true);
  const [selectedComponentId, setSelectedComponentId] = useState<string | null>('fuel_injector_assy');
  const [cameraTarget, setCameraTarget] = useState<{ x: number; y: number; zoom: number } | null>(null);
  const [focusReason, setFocusReason] = useState<string | null>(null);
  const [threeViewerEnabled, setThreeViewerEnabled] = useState(false);
  const [interviewProgress, setInterviewProgress] = useState<'starting' | 'questioning' | 'complete'>('starting');

  // Chat state
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_CHAT);
  const [chatLoading, setChatLoading] = useState(false);

  // Firebase Auth & Cloud Garage sync state
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cloudSessions, setCloudSessions] = useState<CloudDiagnosticSession[]>([]);
  const [cloudBusy, setCloudBusy] = useState(false);
  const [cloudSyncNote, setCloudSyncNote] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    let timeoutId: number;
    if (toastMessage) {
      timeoutId = window.setTimeout(() => setToastMessage(null), 2400);
    }
    return () => window.clearTimeout(timeoutId);
  }, [toastMessage]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setCloudUser(u);
      setAuthReady(true);
      if (!u) {
        setCloudSessions([]);
      }
    });
    return unsubscribe;
  }, []);

  const refreshCloudSessions = useCallback(async (uid: string) => {
    setCloudBusy(true);
    try {
      const [list, cloudRuns, cloudFbs] = await Promise.all([
        listCloudSessions(uid),
        listCloudDiagnosisRuns(uid),
        listCloudFeedback(uid),
      ]);
      setCloudSessions(list);
      if (cloudRuns.length > 0) {
        setDiagnosisRuns((prev) => {
          const map = new Map<string, DiagnosisRunRecord>();
          [...cloudRuns, ...prev].forEach((r) => map.set(r.id, r));
          return Array.from(map.values()).sort((a, b) => b.version - a.version);
        });
      }
      if (cloudFbs.length > 0) {
        setDiagnosisFeedbacks((prev) => {
          const map = new Map<string, DiagnosisFeedbackRecord>();
          [...cloudFbs, ...prev].forEach((f) => map.set(f.id, f));
          return Array.from(map.values());
        });
      }
    } catch {
      setCloudSyncNote('Gagal memuat riwayat cloud.');
    } finally {
      setCloudBusy(false);
    }
  }, []);

  useEffect(() => {
    if (!authReady || !cloudUser) return;
    void refreshCloudSessions(cloudUser.uid);
  }, [authReady, cloudUser, refreshCloudSessions]);

  const handleCloudSignIn = useCallback(async () => {
    setCloudBusy(true);
    setCloudSyncNote(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      await ensureUserProfile(cred.user);
      setCloudSyncNote('Berhasil terhubung ke Garasi Cloud.');
      setToastMessage('Berhasil terhubung ke Garasi Cloud.');
    } catch (err) {
      setCloudSyncNote(
        err instanceof Error && err.message.includes('popup-closed')
          ? 'Login Google dibatalkan.'
          : 'Gagal masuk Google. Silakan coba lagi.'
      );
    } finally {
      setCloudBusy(false);
    }
  }, []);

  const handleCloudSignOut = useCallback(async () => {
    await signOut(auth);
    setCloudSessions([]);
    setCloudSyncNote(null);
  }, []);

  const handleDeleteCloudSession = useCallback(
    async (sessionId: string) => {
      if (!cloudUser) return;
      setCloudBusy(true);
      try {
        await deleteCloudSession(cloudUser.uid, sessionId);
        setCloudSessions((prev) => prev.filter((s) => s.id !== sessionId));
        setCloudSyncNote('Riwayat cloud dihapus.');
        setToastMessage('Riwayat cloud dihapus.');
      } catch {
        setCloudSyncNote('Gagal menghapus riwayat cloud.');
      } finally {
        setCloudBusy(false);
      }
    },
    [cloudUser]
  );

  // Local offline history
  const [savedSessions, setSavedSessions] = useState<SavedSession[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  // Versioned Diagnosis Runs & Feedback (local + Firestore sync)
  const [diagnosisRuns, setDiagnosisRuns] = useState<DiagnosisRunRecord[]>(() => {
    try {
      const raw = localStorage.getItem(RUNS_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as DiagnosisRunRecord[]) : [];
    } catch {
      return [];
    }
  });
  const [diagnosisFeedbacks, setDiagnosisFeedbacks] = useState<DiagnosisFeedbackRecord[]>(() => {
    try {
      const raw = localStorage.getItem(FEEDBACK_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as DiagnosisFeedbackRecord[]) : [];
    } catch {
      return [];
    }
  });

  // Deterministic Safety Assessment merged with any server/AI escalation
  const safetyAssessment = useMemo(() => {
    const rule = evaluateSafety({
      symptomIds: selectedSymptoms,
      sensoryIds: selectedSensory,
      oilAgeKm,
      milCode: milInput,
      measurements: mechanicMeasurements,
    });
    return mergeSafety(rule, aiSafetyOverride);
  }, [selectedSymptoms, selectedSensory, oilAgeKm, milInput, mechanicMeasurements, aiSafetyOverride]);

  // Compute component health statuses & 4-tier differential diagnosis candidates
  const { componentStatuses, candidates, troubleshootingNotes } = useMemo(() => {
    const scores: Record<string, number> = {};
    const reasons: Record<string, string> = {};
    const evFor: Record<string, string[]> = {};
    const evAgainst: Record<string, string[]> = {};
    const checksMap: Record<string, string[]> = {};
    const healthySet = new Set<string>();
    const notes: string[] = [];

    const pushFor = (cid: string, msg: string) => {
      if (!evFor[cid]) evFor[cid] = [];
      if (!evFor[cid].includes(msg)) evFor[cid].push(msg);
    };
    const pushAgainst = (cid: string, msg: string) => {
      if (!evAgainst[cid]) evAgainst[cid] = [];
      if (!evAgainst[cid].includes(msg)) evAgainst[cid].push(msg);
    };
    const pushCheck = (cid: string, msg: string) => {
      if (!checksMap[cid]) checksMap[cid] = [];
      if (!checksMap[cid].includes(msg)) checksMap[cid].push(msg);
    };

    selectedSymptoms.forEach((sid) => {
      const sym = SYMPTOM_OPTIONS.find((s) => s.id === sid);
      if (!sym) return;
      sym.primaryComponents.forEach((cid) => {
        scores[cid] = (scores[cid] ?? 0) + 3;
        reasons[cid] = reasons[cid] || `Kandidat utama untuk gejala "${sym.label}".`;
        pushFor(cid, `Gejala: ${sym.label}`);
      });
      sym.secondaryComponents.forEach((cid) => {
        scores[cid] = (scores[cid] ?? 0) + 1.5;
        reasons[cid] = reasons[cid] || `Perlu diperiksa terkait gejala "${sym.label}".`;
        pushFor(cid, `Gejala terkait: ${sym.label}`);
      });
    });

    selectedSensory.forEach((id) => {
      const ind = SENSORY_INDICATORS.find((item) => item.id === id);
      if (!ind) return;
      notes.push(`Indikator fisik: ${ind.label} → ${ind.analysis}`);
      const primaryWeight = ind.status === 'CRITICAL' ? 4.5 : ind.status === 'WARNING' ? 3 : -2;
      const secondaryWeight = ind.status === 'CRITICAL' ? 2.5 : ind.status === 'WARNING' ? 1.5 : 0;
      ind.primaryComponents.forEach((cid) => {
        scores[cid] = Math.max(0, (scores[cid] ?? 0) + primaryWeight);
        if (ind.status === 'NORMAL') {
          pushAgainst(cid, `${ind.label} (indikasi normal)`);
        } else {
          if (!reasons[cid]) reasons[cid] = `${ind.label}: ${ind.analysis}`;
          pushFor(cid, `Indikator fisik: ${ind.label}`);
          healthySet.delete(cid);
        }
      });
      ind.secondaryComponents.forEach((cid) => {
        if (secondaryWeight > 0) {
          scores[cid] = (scores[cid] ?? 0) + secondaryWeight;
          if (!reasons[cid]) reasons[cid] = `${ind.label}: ${ind.repairAdvice}`;
          pushFor(cid, `Indikator pendukung: ${ind.label}`);
        }
      });
    });

    const codeKey = milInput.trim().toUpperCase();
    const matchedMils = codeKey
      ? MIL_CODES.filter((c) => c.code === codeKey || c.obd2?.toUpperCase() === codeKey)
      : [];
    matchedMils.forEach((matchedMil) => {
      scores[matchedMil.componentId] =
        (scores[matchedMil.componentId] ?? 0) + (matchedMil.severity === 'CRITICAL' ? 5.5 : 3.5);
      reasons[matchedMil.componentId] = `${matchedMil.systemTag} ${matchedMil.code} (${matchedMil.obd2}): ${matchedMil.title}.`;
      pushFor(matchedMil.componentId, `Kode MIL ${matchedMil.code} (${matchedMil.systemTag})`);
      notes.push(`MIL ${matchedMil.code} (${matchedMil.systemTag}: ${matchedMil.title})`);
    });

    Object.entries(answers).forEach(([stepId, ans]) => {
      const staticStep = TROUBLESHOOTING_STEPS.find((s) => s.id === stepId);
      const dynStep = dynamicQuestions.find((q) => q.id === stepId);
      const ansText = ans === 'yes' ? 'Ya' : ans === 'no' ? 'Tidak' : 'Tidak tahu';

      if (dynStep) {
        notes.push(`${dynStep.question} → ${ansText}`);
        if (ans === 'yes' && dynStep.targetComponentId) {
          scores[dynStep.targetComponentId] = (scores[dynStep.targetComponentId] ?? 0) + 1.5;
          pushFor(dynStep.targetComponentId, `Wawancara AI: "${dynStep.question}" (Ya)`);
        }
        return;
      }

      if (!staticStep) return;
      notes.push(`${staticStep.question} → ${ansText}`);
      if (ans === 'unknown') return;

      const eff = ans === 'yes' ? staticStep.yesEffect : staticStep.noEffect;
      eff.boostCritical?.forEach((cid) => {
        scores[cid] = (scores[cid] ?? 0) + 5;
        reasons[cid] = eff.note;
        pushFor(cid, eff.note);
        healthySet.delete(cid);
      });
      eff.boostWarning?.forEach((cid) => {
        scores[cid] = (scores[cid] ?? 0) + 2.5;
        if (!reasons[cid]) reasons[cid] = eff.note;
        pushFor(cid, eff.note);
      });
      eff.markHealthy?.forEach((cid) => {
        healthySet.add(cid);
        scores[cid] = Math.max(0, (scores[cid] ?? 0) - 4);
        reasons[cid] = eff.note;
        pushAgainst(cid, eff.note);
      });
    });

    const mechFindings = evaluateMechanicMeasurements(mechanicMeasurements);
    mechFindings.forEach((f) => {
      notes.push(f.note);
      scores[f.componentId] = Math.max(0, (scores[f.componentId] ?? 0) + f.scoreDelta);
      if (f.polarity === 'for') {
        pushFor(f.componentId, f.note);
        if (!reasons[f.componentId]) reasons[f.componentId] = f.note;
        healthySet.delete(f.componentId);
      } else {
        pushAgainst(f.componentId, f.note);
        healthySet.add(f.componentId);
      }
    });

    Object.entries(aiOverrides).forEach(([cid, info]) => {
      scores[cid] = (scores[cid] ?? 0) + (info.status === 'CRITICAL' ? 6 : 3.5);
      reasons[cid] = info.reason;
      info.evidenceFor?.forEach((ev) => pushFor(cid, ev));
      info.evidenceAgainst?.forEach((ev) => pushAgainst(cid, ev));
      info.checks?.forEach((ch) => pushCheck(cid, ch));
      healthySet.delete(cid);
    });

    if (oilAgeKm >= 4000) {
      scores.engine_oil = Math.max(scores.engine_oil ?? 0, 4.2);
      if (!reasons.engine_oil) {
        reasons.engine_oil = `Usia oli sudah ${oilAgeKm.toLocaleString('id-ID')} km (melewati batas ganti umum).`;
      }
      pushFor('engine_oil', `Usia oli ${oilAgeKm.toLocaleString('id-ID')} km`);
    } else if (oilAgeKm >= 3000) {
      scores.engine_oil = Math.max(scores.engine_oil ?? 0, 2.2);
      if (!reasons.engine_oil) {
        reasons.engine_oil = `Usia oli mencapai ${oilAgeKm.toLocaleString('id-ID')} km. Disarankan ganti oli rutin.`;
      }
      pushFor('engine_oil', `Usia oli ${oilAgeKm.toLocaleString('id-ID')} km`);
    }
    if (odometerKm >= 12000) {
      scores.air_filter = Math.max(scores.air_filter ?? 0, 1.8);
      scores.spark_plug = Math.max(scores.spark_plug ?? 0, 1.8);
      if (!reasons.air_filter) {
        reasons.air_filter = `Odometer ${odometerKm.toLocaleString('id-ID')} km. Cek/ganti filter udara berkala.`;
      }
      if (!reasons.spark_plug) {
        reasons.spark_plug = `Odometer ${odometerKm.toLocaleString('id-ID')} km. Cek celah & kondisi elektroda busi.`;
      }
    }
    if (odometerKm >= 20000 && motorCategory === 'matic_injeksi') {
      scores.cvt_unit = Math.max(scores.cvt_unit ?? 0, 2.0);
      if (!reasons.cvt_unit) {
        reasons.cvt_unit = `Odometer ${odometerKm.toLocaleString('id-ID')} km. Periksa keausan V-Belt & roller CVT.`;
      }
    }

    const statusMap: Record<string, HealthStatus> = {};
    const list: DiagnosisCandidate[] = [];

    Object.entries(scores).forEach(([cid, score]) => {
      const hasConflict = (evFor[cid]?.length ?? 0) > 0 && (evAgainst[cid]?.length ?? 0) > 0;
      const aiTier = aiOverrides[cid]?.likelihood;

      if (healthySet.has(cid) && score < 2) {
        statusMap[cid] = 'HEALTHY';
        return;
      }

      if (score < 1.0 && !aiTier) return;

      let likelihood: LikelihoodTier = aiTier ?? 'LOW';
      if (!aiTier) {
        if (hasConflict && score < 5.5) likelihood = 'UNDETERMINED';
        else if (score >= 4.5) likelihood = 'STRONG';
        else if (score >= 2.5) likelihood = 'MEDIUM';
        else likelihood = 'LOW';
      }

      const status: HealthStatus =
        likelihood === 'STRONG' ? 'CRITICAL' : 'WARNING';
      const confidenceLabel: 'Tinggi' | 'Sedang' | 'Rendah' =
        likelihood === 'STRONG' ? 'Tinggi' : likelihood === 'MEDIUM' ? 'Sedang' : 'Rendah';

      statusMap[cid] = status;
      list.push({
        componentId: cid,
        status,
        confidenceLabel,
        likelihood,
        score,
        reason: reasons[cid] ?? 'Perlu diperiksa berdasarkan gejala yang dimasukkan.',
        evidenceFor: evFor[cid] ?? [],
        evidenceAgainst: evAgainst[cid] ?? [],
        checks: checksMap[cid] ?? [],
        verificationStatus: 'general_reference',
      });
    });

    healthySet.forEach((cid) => {
      if (!statusMap[cid]) statusMap[cid] = 'HEALTHY';
    });

    list.sort((a, b) => b.score - a.score);
    return {
      componentStatuses: statusMap,
      candidates: list.slice(0, 5),
      troubleshootingNotes: notes,
    };
  }, [
    selectedSymptoms,
    selectedSensory,
    milInput,
    answers,
    dynamicQuestions,
    aiOverrides,
    odometerKm,
    oilAgeKm,
    motorCategory,
    mechanicMeasurements,
  ]);

  useEffect(() => {
    if (candidates.length === 0) return;
    const topComp = getComponentById(candidates[0].componentId);
    const profile = MOTOR_PROFILES.find((m) => m.id === motorCategory);
    if (!topComp || !profile) return;

    const symptomLabels = selectedSymptoms
      .map((id) => SYMPTOM_OPTIONS.find((s) => s.id === id)?.label)
      .filter(Boolean) as string[];

    const newSession: SavedSession = {
      id: `${motorBrand}-${motorCategory}-${selectedSymptoms.join(',')}-${milInput}`,
      date: new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short' }),
      motorName: selectedModelName || profile.name.split('·')[0].trim(),
      brand: motorBrand,
      odometerKm,
      symptoms: symptomLabels,
      milCode: milInput || undefined,
      topComponent: topComp.shortName,
    };

    setSavedSessions((prev) => {
      const deduped = [newSession, ...prev.filter((s) => s.id !== newSession.id)].slice(0, 6);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(deduped));
      } catch {
        // Ignore storage quota errors
      }
      return deduped;
    });
  }, [candidates, motorBrand, motorCategory, selectedModelName, odometerKm, selectedSymptoms, milInput]);

  useEffect(() => {
    if (!focusReason) return;
    const t = window.setTimeout(() => setFocusReason(null), 5000);
    return () => window.clearTimeout(t);
  }, [focusReason]);

  const activeProfile = MOTOR_PROFILES.find((m) => m.id === motorCategory)!;
  const activeComponent = getComponentById(selectedComponentId);

  const activeMatchedMils = useMemo(() => {
    const codeKey = milInput.trim().toUpperCase();
    if (!codeKey) return [];
    return MIL_CODES.filter((c) => c.code === codeKey || c.obd2?.toUpperCase() === codeKey);
  }, [milInput]);

  const sensoryLabels = useMemo(
    () =>
      selectedSensory
        .map((id) => SENSORY_INDICATORS.find((item) => item.id === id)?.label)
        .filter(Boolean) as string[],
    [selectedSensory]
  );

  const symptomLabels = useMemo(
    () =>
      selectedSymptoms
        .map((id) => SYMPTOM_OPTIONS.find((s) => s.id === id)?.label)
        .filter(Boolean) as string[],
    [selectedSymptoms]
  );

  const activeKnowledgeRefs = useMemo(
    () =>
      retrieveKnowledgeChunks({
        familyId: vehicleFamilyId,
        componentId: selectedComponentId,
        symptomIds: selectedSymptoms,
        limit: 3,
      }),
    [vehicleFamilyId, selectedComponentId, selectedSymptoms]
  );

  const mechanicContext: MechanicContextPayload = {
    event: selectedComponentId ? 'HOTSPOT_SELECTED' : 'DIAGNOSIS_SYNC',
    motor_brand: motorBrand,
    vehicle_family_id: vehicleFamilyId,
    motor_model: selectedModelName || activeProfile.name,
    fuel_system: activeProfile.fuelSystem,
    odometer_km: odometerKm,
    oil_age_km: oilAgeKm,
    component_id: selectedComponentId,
    component_name: activeComponent?.name ?? null,
    diagnosis_status: selectedComponentId
      ? componentStatuses[selectedComponentId] ?? 'NEUTRAL'
      : 'NEUTRAL',
    active_view_mode: viewMode,
    simulation_fault: faultSimulation,
    selected_symptoms: symptomLabels,
    sensory_findings: sensoryLabels,
    occurrence_conditions: occurrenceConditions,
    mil_code: milInput.trim() || null,
    troubleshooting_notes: troubleshootingNotes,
    knowledge_refs: activeKnowledgeRefs.map((k) => k.id),
    audience_mode: audienceMode,
    safety_level: safetyAssessment.level,
    mechanic_measurements: mechanicMeasurements,
  };

  const handleSelectVehicleFamily = useCallback((fid: VehicleFamilyId) => {
    const fam = getVehicleFamilyById(fid);
    setVehicleFamilyId(fam.id);
    setMotorCategory(fam.category);
    setSelectedModelName(fam.name);
    setActiveSection('workspace');
  }, []);

  const handleRecordRun = useCallback(async () => {
    const nextVersion = diagnosisRuns.length + 1;
    const topComp = candidates[0]
      ? getComponentById(candidates[0].componentId)?.shortName ?? 'Pemeriksaan Umum'
      : 'Pemeriksaan Umum';
    const sessionId = `${motorCategory}_${vehicleFamilyId}`.replace(/[^a-zA-Z0-9_-]/g, '_');
    const newRun: DiagnosisRunRecord = {
      id: `run_v${nextVersion}_${Date.now()}`,
      sessionId,
      version: nextVersion,
      createdAt: new Date().toISOString(),
      motorFamilyId: vehicleFamilyId,
      motorName: selectedModelName || activeProfile.name,
      safetyLevel: safetyAssessment.level,
      topComponent: topComp,
      summary:
        candidates[0]?.reason ||
        `Snapshot diagnosa untuk ${symptomLabels.join(', ') || 'pemeriksaan umum'}.`,
      symptoms: symptomLabels.slice(0, 12),
      candidateSummary: candidates
        .slice(0, 3)
        .map((c) => getComponentById(c.componentId)?.shortName ?? c.componentId)
        .join(', '),
      sourcesCount: activeKnowledgeRefs.length,
    };

    const nextRuns = [newRun, ...diagnosisRuns].slice(0, 25);
    setDiagnosisRuns(nextRuns);
    try {
      localStorage.setItem(RUNS_STORAGE_KEY, JSON.stringify(nextRuns));
    } catch {
      // Ignore quota errors
    }

    if (cloudUser) {
      try {
        await saveCloudDiagnosisRun(cloudUser, newRun);
        setCloudSyncNote(`Run v${nextVersion} tersimpan ke cloud.`);
        setToastMessage(`Run v${nextVersion} tersimpan ke cloud.`);
      } catch {
        setCloudSyncNote(`Run v${nextVersion} tersimpan lokal (gagal sinkron cloud).`);
        setToastMessage(`Run v${nextVersion} tersimpan lokal.`);
      }
    } else {
      setToastMessage(`Run v${nextVersion} tersimpan lokal.`);
    }
  }, [
    diagnosisRuns,
    candidates,
    motorCategory,
    vehicleFamilyId,
    selectedModelName,
    activeProfile.name,
    safetyAssessment.level,
    symptomLabels,
    activeKnowledgeRefs.length,
    cloudUser,
  ]);

  const handleSubmitFeedback = useCallback(
    async (payload: {
      runId: string;
      sessionId: string;
      rating: FeedbackRating;
      actualCause: string;
      note: string;
    }) => {
      const fb: DiagnosisFeedbackRecord = {
        id: `fb_${Date.now()}`,
        sessionId: payload.sessionId,
        runId: payload.runId,
        rating: payload.rating,
        actualCause: payload.actualCause,
        note: payload.note,
        createdAt: new Date().toISOString(),
      };
      const nextFbs = [fb, ...diagnosisFeedbacks].slice(0, 25);
      setDiagnosisFeedbacks(nextFbs);
      try {
        localStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(nextFbs));
      } catch {
        // Ignore quota errors
      }
      if (cloudUser) {
        try {
          await saveCloudFeedback(cloudUser, fb);
          setCloudSyncNote('Umpan balik tersimpan ke cloud.');
        } catch {
          setCloudSyncNote('Umpan balik tersimpan lokal (gagal sinkron cloud).');
        }
      }
    },
    [diagnosisFeedbacks, cloudUser]
  );

  const focusComponent = useCallback((componentId: string, zoom?: number, mode?: VisualMode, reason?: string) => {
    const comp = getComponentById(componentId);
    if (!comp) return;
    setSelectedComponentId(comp.id);
    if (mode) setViewMode(mode);
    setCameraTarget({
      x: comp.camera.x,
      y: comp.camera.y,
      zoom: zoom ?? comp.camera.zoom,
    });
    if (reason) setFocusReason(reason);
  }, []);

  const applyVisualAction = useCallback(
    (action: VisualAction) => {
      const comp = getComponentById(action.target_component);
      if (!comp) return;
      if (action.trigger_animation === 'fault') setFaultSimulation(true);
      if (action.trigger_animation === 'normal') setFaultSimulation(false);
      focusComponent(
        comp.id,
        action.camera_zoom ?? comp.camera.zoom,
        action.switch_mode ?? (viewMode === 'ISOLATION' ? 'CUTAWAY' : viewMode),
        action.focus_reason || `Menyorot ${comp.name}`
      );
    },
    [focusComponent, viewMode]
  );

  const sendMechanicMessage = useCallback(
    async (
      text: string,
      overrideComponentId?: string,
      image?: { dataUrl: string; base64: string; mimeType: string }
    ) => {
      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        text,
        timestamp: formatNow(),
        contextComponentId: overrideComponentId ?? selectedComponentId ?? undefined,
        imageDataUrl: image?.dataUrl,
      };
      setMessages((prev) => [...prev, userMsg]);
      setDrawerTab('chat');
      setChatLoading(true);

      const compForCtx = getComponentById(overrideComponentId ?? selectedComponentId);
      const ctxPayload: MechanicContextPayload = {
        ...mechanicContext,
        event: 'USER_CHAT',
        component_id: compForCtx?.id ?? null,
        component_name: compForCtx?.name ?? null,
      };

      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 30000);

      try {
        const resp = await fetch('/api/mechanic-chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            message: text,
            context: ctxPayload,
            history: messages.slice(-6).map((m) => ({ role: m.role, text: m.text })),
            ...(image?.base64
              ? { imageBase64: image.base64, imageMimeType: image.mimeType }
              : {}),
          }),
        });
        const contentType = resp.headers.get('content-type') || '';
        const data = contentType.includes('application/json')
          ? await resp.json()
          : { error: `Respons server tidak valid (HTTP ${resp.status}).` };
        if (!resp.ok) {
          throw new Error(data.error || 'Gagal mendapatkan balasan dari AI Mekanik.');
        }

        if (data.safety) {
          setAiSafetyOverride((prev) => mergeSafety(data.safety, prev));
        }

        const aiMsg: ChatMessage = {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: data.reply_text || 'Silakan periksa komponen yang disorot pada layar visual.',
          timestamp: formatNow(),
          visualAction: data.visual_action,
          repairGuide: data.repair_guide,
          safety: data.safety,
        };
        setMessages((prev) => [...prev, aiMsg]);

        if (data.visual_action?.target_component) {
          applyVisualAction(data.visual_action);
        }
      } catch (err) {
        const isAbort = err instanceof Error && err.name === 'AbortError';
        const errMsg: ChatMessage = {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text: isAbort
            ? 'Waktu tunggu AI Mekanik habis (timeout 30 dtk). Silakan kirim ulang pertanyaan Anda.'
            : err instanceof Error
            ? err.message
            : 'Koneksi ke AI Mekanik terputus.',
          timestamp: formatNow(),
          error: true,
        };
        setMessages((prev) => [...prev, errMsg]);
      } finally {
        window.clearTimeout(timeoutId);
        setChatLoading(false);
      }
    },
    [applyVisualAction, mechanicContext, messages, selectedComponentId]
  );

  const handleToggleSymptom = (id: string) => {
    setSelectedSymptoms((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleCondition = (cond: string) => {
    setOccurrenceConditions((prev) =>
      prev.includes(cond) ? prev.filter((item) => item !== cond) : [...prev, cond]
    );
  };

  const handleResetDiagnosis = () => {
    setActiveSection('workspace');
    setDrawerTab('diagnose');
    setSelectedSymptoms([]);
    setSelectedSensory([]);
    setOccurrenceConditions([]);
    setMilInput('');
    setAnswers({});
    setDynamicQuestions([]);
    setAiOverrides({});
    setAiSafetyOverride(null);
    setMechanicMeasurements({});
    setFocusReason(null);
    setFaultSimulation(false);
    setCameraTarget({ x: 500, y: 280, zoom: 1 });
  };

  const handleSelectMilForVisual = (code: MilCode) => {
    setMilInput(code.code);
    setFaultSimulation(true);
    setActiveSection('workspace');
    setDrawerTab('diagnose');
    focusComponent(code.componentId, 2.2, 'X_RAY', `Kode MIL ${code.systemTag} ${code.code}: ${code.title}`);
  };

  const handleAskAiAboutComponent = (id: string, prompt?: string) => {
    const comp = getComponentById(id);
    if (!comp) return;
    setSelectedComponentId(id);
    sendMechanicMessage(
      prompt || `Jelaskan kondisi dan cara cek ${comp.name} untuk motor ${selectedModelName || activeProfile.name}.`,
      id
    );
  };

  const handleOpenChecklist = (compId?: string) => {
    setChecklistCompId(compId ?? candidates[0]?.componentId ?? selectedComponentId);
    setChecklistOpen(true);
  };

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-[#0F172A] text-[#F8FAFC]">
      {/* Toast Notification System (motodiag pattern) */}
      {toastMessage && (
        <div
          className="fixed top-4 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-lg bg-[#10243e] border border-[#38bdff]/60 text-xs font-medium text-[#f0f7ff] shadow-lg animate-slide-in"
        >
          <span className="flex items-center gap-2">
            <Check className="w-4 h-4 text-[#22c55e]" />
            {toastMessage}
          </span>
        </div>
      )}

      <TopBar
        activeSection={activeSection}
        onNavigate={setActiveSection}
        onResetDiagnosis={handleResetDiagnosis}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
      />

      {/* Main Content Area */}
      <main className="flex-1 min-h-0 overflow-hidden">
        <Suspense fallback={<div className="flex h-full items-center justify-center text-sm text-[var(--color-text-muted)]">Memuat...</div>}>
        {activeSection === 'home' && (
          <DashboardView
            motorCategory={motorCategory}
            selectedModelId={selectedModelId}
            selectedModelName={selectedModelName}
            vehicleMeta={vehicleMeta}
            odometerKm={odometerKm}
            oilAgeKm={oilAgeKm}
            safetyAssessment={safetyAssessment}
            candidates={candidates}
            savedSessions={savedSessions}
            onStartNewDiagnosis={handleResetDiagnosis}
            onResumeWorkspace={() => setActiveSection('workspace')}
            onOpenMilReference={() => setActiveSection('mil')}
            onOpenChecklist={() => handleOpenChecklist()}
            onSelectQuickComponent={(cid) => {
              setActiveSection('workspace');
              focusComponent(cid, undefined, 'X_RAY');
            }}
          />
        )}

        {activeSection === 'workspace' && (
          <div className="flex flex-col h-full overflow-hidden">
            <BikeProfileBar
              motorBrand={motorBrand}
              motorCategory={motorCategory}
              selectedModelName={selectedModelName || activeProfile.name}
              odometerKm={odometerKm}
              oilAgeKm={oilAgeKm}
            />
            <div className="flex flex-col lg:flex-row flex-1 min-h-0 overflow-hidden">
            {/* Mobile Workspace Pane Switcher (prevents 52%/48% squishing on phones) */}
            <div className="flex lg:hidden items-center gap-1 p-1.5 bg-[#0F172A] border-b border-[#334155] shrink-0">
              <button
                type="button"
                onClick={() => setMobileWorkspacePane('visual')}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-semibold rounded cursor-pointer transition-colors ${
                  mobileWorkspacePane === 'visual'
                    ? 'bg-[#38BDF8] text-[#0F172A]'
                    : 'bg-[#1E293B] text-[#94A3B8]'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Visual X-Ray</span>
              </button>
              <button
                type="button"
                onClick={() => setMobileWorkspacePane('diagnose')}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-semibold rounded cursor-pointer transition-colors ${
                  mobileWorkspacePane === 'diagnose'
                    ? 'bg-[#38BDF8] text-[#0F172A]'
                    : 'bg-[#1E293B] text-[#94A3B8]'
                }`}
              >
                <ClipboardList className="w-3.5 h-3.5" />
                <span>Diagnosa & AI ({candidates.length})</span>
              </button>
            </div>

            {/* Visual Canvas Zone */}
            <div
              className={`${
                mobileWorkspacePane === 'visual' ? 'flex-1' : 'hidden'
              } lg:block lg:h-full lg:w-[60%] min-h-0 lg:border-r border-[#334155] shrink-0`}
            >
              <MotorcycleCanvas
                motorCategory={motorCategory}
                familyId={vehicleFamilyId}
                selectedModelId={selectedModelId}
                variantConfirmed={vehicleMeta.confirmed}
                viewMode={viewMode}
                onChangeViewMode={setViewMode}
                faultSimulation={faultSimulation}
                onToggleFault={setFaultSimulation}
                componentStatuses={componentStatuses}
                selectedComponentId={selectedComponentId}
                onSelectComponent={(id) => {
                  const comp = getComponentById(id);
                  setSelectedComponentId(id);
                  if (comp && viewMode !== 'ISOLATION') {
                    setCameraTarget({
                      x: comp.camera.x,
                      y: comp.camera.y,
                      zoom: Math.max(1.6, comp.camera.zoom - 0.2),
                    });
                  }
                }}
                cameraTarget={cameraTarget}
                onClearCameraTarget={() => setCameraTarget(null)}
                focusReason={focusReason}
                onAskAiAboutComponent={handleAskAiAboutComponent}
              />
            </div>

            {/* Diagnostic & AI Drawer Zone */}
            <div
              className={`${
                mobileWorkspacePane === 'diagnose' ? 'flex flex-1' : 'hidden'
              } lg:flex flex-col min-h-0 lg:w-[40%] bg-[#0F172A] overflow-hidden`}
            >
              <div className="flex items-center border-b border-[#334155] px-4 shrink-0 bg-[#0F172A]">
                <button
                  type="button"
                  onClick={() => setDrawerTab('diagnose')}
                  className={`relative py-3 px-1 mr-6 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    drawerTab === 'diagnose'
                      ? 'text-[#38BDF8]'
                      : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  Diagnosa & Panduan
                  {candidates.length > 0 && (
                    <span className="ml-1.5 font-mono text-[11px] text-[#F59E0B]">
                      {candidates.length}
                    </span>
                  )}
                  {drawerTab === 'diagnose' && (
                    <span className="absolute left-0 right-0 bottom-0 h-0.5 bg-[#38BDF8]" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setDrawerTab('chat')}
                  className={`relative py-3 px-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    drawerTab === 'chat'
                      ? 'text-[#38BDF8]'
                      : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  AI Mekanik
                  {drawerTab === 'chat' && (
                    <span className="absolute left-0 right-0 bottom-0 h-0.5 bg-[#38BDF8]" />
                  )}
                </button>
              </div>

              <div className="flex-1 min-h-0 overflow-hidden">
                {drawerTab === 'diagnose' ? (
                  <DiagnosticPanel
                    audienceMode={audienceMode}
                    onChangeAudienceMode={setAudienceMode}
                    safetyAssessment={safetyAssessment}
                    mechanicMeasurements={mechanicMeasurements}
                    onChangeMeasurements={setMechanicMeasurements}
                    motorBrand={motorBrand}
                    onChangeMotorBrand={setMotorBrand}
                    motorCategory={motorCategory}
                    vehicleFamilyId={vehicleFamilyId}
                    onChangeMotorCategory={(cat) => {
                      setMotorCategory(cat);
                      setVehicleFamilyId(getDefaultFamilyForCategory(cat).id);
                    }}
                    selectedModelId={selectedModelId}
                    onSelectCuratedModel={(model) => {
                      if (!model) {
                        setSelectedModelId(null);
                        return;
                      }
                      setSelectedModelId(model.id);
                      setMotorBrand(model.brand);
                      setMotorCategory(model.category);
                      setVehicleFamilyId(model.familyId);
                      setSelectedModelName(model.name);
                      setVehicleMeta((prev) => ({
                        ...prev,
                        year: prev.year || model.yearRange,
                        variant: model.features.slice(0, 2).join(' / '),
                        confirmed: true,
                      }));
                    }}
                    selectedModelName={selectedModelName}
                    onChangeModelName={setSelectedModelName}
                    vehicleMeta={vehicleMeta}
                    onChangeVehicleMeta={setVehicleMeta}
                    odometerKm={odometerKm}
                    onChangeOdometerKm={setOdometerKm}
                    oilAgeKm={oilAgeKm}
                    onChangeOilAgeKm={setOilAgeKm}
                    selectedSymptoms={selectedSymptoms}
                    onToggleSymptom={handleToggleSymptom}
                    selectedSensory={selectedSensory}
                    onToggleSensory={(id) =>
                      setSelectedSensory((prev) =>
                        prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
                      )
                    }
                    occurrenceConditions={occurrenceConditions}
                    onToggleCondition={handleToggleCondition}
                    milInput={milInput}
                    onChangeMilInput={setMilInput}
                    onOpenReport={() => setReportOpen(true)}
                    onOpenChecklist={handleOpenChecklist}
                    answers={answers}
                    onAnswerStep={(stepId, ans) =>
                      setAnswers((prev) => ({ ...prev, [stepId]: ans }))
                    }
                    onResetAnswers={() => setAnswers({})}
                    dynamicQuestions={dynamicQuestions}
                    onAddDynamicQuestions={(qs) =>
                      setDynamicQuestions((prev) => [...prev, ...qs])
                    }
                    privacyConsent={privacyConsent}
                    onChangePrivacyConsent={setPrivacyConsent}
                    candidates={candidates}
                    onFocusComponent={(cid) => {
                      setFaultSimulation(true);
                      focusComponent(cid, undefined, viewMode === 'ISOLATION' ? 'CUTAWAY' : viewMode);
                    }}
                    onAskAiForDiagnosis={() => {
                      const topNames = candidates
                        .slice(0, 3)
                        .map((c) => getComponentById(c.componentId)?.name)
                        .filter(Boolean)
                        .join(', ');
                      const sensoryText =
                        sensoryLabels.length > 0 ? ` Indikator fisik: ${sensoryLabels.join(', ')}.` : '';
                      const condText =
                        occurrenceConditions.length > 0
                          ? ` Kondisi: ${occurrenceConditions.join(', ')}.`
                          : '';
                      sendMechanicMessage(
                        `Motor saya ${selectedModelName || activeProfile.name}. Gejala: ${symptomLabels.join(', ') || 'sesuai kode MIL ' + milInput}.${sensoryText}${condText} Hasil diagnosa awal menyorot: ${topNames}. Tolong jelaskan urutan pemeriksaan paling efektif dan estimasi biayanya.`
                      );
                    }}
                    onApplyAiDiagnosis={(payload) => {
                      if (payload.safety) {
                        setAiSafetyOverride((prev) => mergeSafety(payload.safety!, prev));
                      }
                      const map: Record<string, AiOverrideEntry> = {};
                      payload.candidates.forEach((c) => {
                        map[c.componentId] = {
                          status: c.status,
                          likelihood: c.likelihood,
                          reason: c.reason,
                          evidenceFor: c.evidenceFor,
                          evidenceAgainst: c.evidenceAgainst,
                          checks: c.checks,
                        };
                      });
                      setAiOverrides(map);
                      setFaultSimulation(true);
                      if (payload.candidates[0]) {
                        focusComponent(
                          payload.candidates[0].componentId,
                          2.1,
                          'X_RAY',
                          'Hasil analisa AI menyorot komponen prioritas'
                        );
                      }
                    }}
                    onSendComplaintMediaToChat={(text, m: ComplaintMedia) => {
                      if (m.kind === 'image' && m.base64) {
                        sendMechanicMessage(text, undefined, {
                          dataUrl: m.previewUrl,
                          base64: m.base64,
                          mimeType: m.mimeType,
                        });
                      }
                    }}
                    savedSessions={savedSessions}
                    cloudSlot={
                      <CloudGarageBar
                        user={cloudUser}
                        authReady={authReady}
                        cloudSessions={cloudSessions}
                        busy={cloudBusy}
                        syncNote={cloudSyncNote}
                        onSignIn={handleCloudSignIn}
                        onSignOut={handleCloudSignOut}
                        onRefresh={() => {
                          if (cloudUser) void refreshCloudSessions(cloudUser.uid);
                        }}
                        onSaveCurrent={async () => {
                          if (!cloudUser) return;
                          setCloudBusy(true);
                          setCloudSyncNote(null);
                          try {
                            const topComp = candidates[0]
                              ? getComponentById(candidates[0].componentId)?.shortName ?? 'Injektor BBM'
                              : 'Cek Umum';
                            const saved = await saveCloudSession(cloudUser, {
                              id: `${motorBrand}_${motorCategory}_${milInput || 'sym'}_${Date.now()}`,
                              motorName: selectedModelName || activeProfile.name,
                              brand: motorBrand,
                              category: motorCategory,
                              odometerKm,
                              oilAgeKm,
                              symptoms: symptomLabels,
                              milCode: milInput.trim(),
                              topComponent: topComp,
                              dateLabel: new Date().toLocaleDateString('id-ID', {
                                day: '2-digit',
                                month: 'short',
                              }),
                            });
                            setCloudSessions((prev) => [
                              saved,
                              ...prev.filter((item) => item.id !== saved.id),
                            ]);
                            setCloudSyncNote('Sesi diagnosa tersimpan ke cloud.');
                            setToastMessage('Sesi diagnosa tersimpan ke cloud.');
                          } catch {
                            setCloudSyncNote('Gagal menyimpan sesi ke cloud.');
                          } finally {
                            setCloudBusy(false);
                          }
                        }}
                        onLoadSession={(s) => {
                          setMotorBrand(s.brand);
                          setMotorCategory(s.category);
                          setSelectedModelName(s.motorName);
                          setOdometerKm(s.odometerKm);
                          setOilAgeKm(s.oilAgeKm);
                          setMilInput(s.milCode);
                          const mappedSymIds = SYMPTOM_OPTIONS.filter((o) =>
                            s.symptoms.includes(o.label)
                          ).map((o) => o.id);
                          setSelectedSymptoms(mappedSymIds);
                          setCloudSyncNote(`Dimuat: ${s.motorName}`);
                        }}
                        onDeleteSession={handleDeleteCloudSession}
                      />
                    }
                  />
                ) : (
                  <MechanicChat
                    messages={messages}
                    loading={chatLoading}
                    context={mechanicContext}
                    onSendMessage={(txt, img) => sendMechanicMessage(txt, undefined, img)}
                    onApplyVisualAction={applyVisualAction}
                  />
                )}
              </div>
            </div>
            </div>
          </div>
        )}

        {activeSection === 'knowledge' && (
          <KnowledgeHubView
            activeFamilyId={vehicleFamilyId}
            activeModelName={selectedModelName || activeProfile.name}
            onSelectFamily={handleSelectVehicleFamily}
            runs={diagnosisRuns}
            feedbacks={diagnosisFeedbacks}
            cloudSignedIn={Boolean(cloudUser)}
            onRecordRun={handleRecordRun}
            onSubmitFeedback={handleSubmitFeedback}
          />
        )}
        {activeSection === 'compare' && <ComparisonSplitView />}
        {activeSection === 'mil' && (
          <MilReferenceView onSelectMilForVisual={handleSelectMilForVisual} />
        )}
        </Suspense>
      </main>

      <Suspense fallback={null}>
        <RepairChecklistModal
          open={checklistOpen}
          onClose={() => setChecklistOpen(false)}
          motorCategory={motorCategory}
          motorModel={selectedModelName || activeProfile.name}
          symptoms={symptomLabels}
          sensoryFindings={sensoryLabels}
          occurrenceConditions={occurrenceConditions}
          safetyAssessment={safetyAssessment}
          candidates={candidates}
          initialComponentId={checklistCompId}
          onAskAiFollowup={(prompt) => {
            setActiveSection('workspace');
            sendMechanicMessage(prompt);
          }}
          onOpenReport={() => {
            setChecklistOpen(false);
            setReportOpen(true);
          }}
        />

        <WorkshopReportModal
          open={reportOpen}
          onClose={() => setReportOpen(false)}
          audienceMode={audienceMode}
          safetyAssessment={safetyAssessment}
          mechanicMeasurements={mechanicMeasurements}
          motorModel={selectedModelName || activeProfile.name}
          odometerKm={odometerKm}
          oilAgeKm={oilAgeKm}
          symptoms={symptomLabels}
          sensoryFindings={sensoryLabels}
          milCode={milInput.trim()}
          milTitle={activeMatchedMils.map((m) => `${m.systemTag}: ${m.title}`).join(' / ') || undefined}
          candidates={candidates}
          troubleshootingNotes={troubleshootingNotes}
        />
      </Suspense>

      {/* Mobile Thumb-Friendly Bottom Navigation Bar */}
      <nav
        aria-label="Navigasi seluler"
        className="grid grid-cols-5 md:hidden bg-[#0F172A] border-t border-[#334155] shrink-0 z-30 px-1 py-1"
      >
        {(
          [
            { id: 'home', label: 'Beranda', Icon: Home },
            { id: 'workspace', label: 'Diagnosa', Icon: Wrench },
            { id: 'knowledge', label: 'Data', Icon: BookOpen },
            { id: 'compare', label: 'Banding', Icon: Columns2 },
            { id: 'mil', label: 'MIL', Icon: Cpu },
          ] as { id: AppSection; label: string; Icon: typeof Home }[]
        ).map(({ id, label, Icon }) => {
          const active = activeSection === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveSection(id)}
              className={`flex flex-col items-center justify-center gap-0.5 py-2 mx-0.5 rounded-md text-[10px] font-medium cursor-pointer transition-colors ${
                active
                  ? 'text-[#38BDF8] bg-[#1E293B]'
                  : 'text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1E293B]/50'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      <OfflineIndicator />
      <PWAInstallBanner />
    </div>
  );
}
