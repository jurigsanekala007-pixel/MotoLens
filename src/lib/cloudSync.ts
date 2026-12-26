import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import type {
  DiagnosisFeedbackRecord,
  DiagnosisRunRecord,
  FeedbackRating,
  MotorBrand,
  MotorCategory,
  SafetyLevel,
  VehicleFamilyId,
} from '../types/motolens.ts';
import { db, handleFirestoreError, OperationType } from './firebase.ts';

export interface CloudDiagnosticSession {
  id: string;
  ownerId: string;
  motorName: string;
  brand: MotorBrand;
  category: MotorCategory;
  odometerKm: number;
  oilAgeKm: number;
  symptoms: string[];
  milCode: string;
  topComponent: string;
  dateLabel: string;
}

const VALID_BRANDS: MotorBrand[] = ['universal', 'honda', 'yamaha', 'suzuki', 'kawasaki'];
const VALID_CATEGORIES: MotorCategory[] = [
  'matic_injeksi',
  'bebek_injeksi',
  'sport_injeksi',
  'karburator',
];

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 100);
  return cleaned.length > 0 ? cleaned : `session_${Date.now()}`;
}

function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function trimStr(value: string | null | undefined, max: number, fallback = ''): string {
  const v = (value ?? fallback).trim();
  return (v.length > 0 ? v : fallback).slice(0, max);
}

export async function ensureUserProfile(user: User): Promise<void> {
  const uid = user.uid;
  const userPath = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  const displayName = trimStr(user.displayName, 80, 'Pengendara MotoLens');
  const email = trimStr(user.email, 160, 'unknown@example.com');
  const photoURL = user.photoURL ? trimStr(user.photoURL, 500) : undefined;

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid,
        displayName,
        email,
        ...(photoURL ? { photoURL } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        displayName,
        email,
        ...(photoURL ? { photoURL } : {}),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, snapSafeOp(error), userPath);
  }
}

function snapSafeOp(_error: unknown): OperationType {
  return OperationType.WRITE;
}

export async function listCloudSessions(uid: string): Promise<CloudDiagnosticSession[]> {
  const sessionsPath = `users/${uid}/sessions`;
  try {
    const q = query(
      collection(db, 'users', uid, 'sessions'),
      where('ownerId', '==', uid),
      limit(20)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        ownerId: String(data.ownerId ?? uid),
        motorName: String(data.motorName ?? ''),
        brand: VALID_BRANDS.includes(data.brand) ? data.brand : 'universal',
        category: VALID_CATEGORIES.includes(data.category) ? data.category : 'matic_injeksi',
        odometerKm: Number(data.odometerKm ?? 0),
        oilAgeKm: Number(data.oilAgeKm ?? 0),
        symptoms: Array.isArray(data.symptoms) ? data.symptoms.map(String) : [],
        milCode: String(data.milCode ?? ''),
        topComponent: String(data.topComponent ?? ''),
        dateLabel: String(data.dateLabel ?? ''),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, sessionsPath);
  }
}

export async function saveCloudSession(
  user: User,
  session: Omit<CloudDiagnosticSession, 'ownerId'>
): Promise<CloudDiagnosticSession> {
  const uid = user.uid;
  const sessionId = sanitizeId(session.id);
  const path = `users/${uid}/sessions/${sessionId}`;

  await ensureUserProfile(user);

  const payload = {
    ownerId: uid,
    motorName: trimStr(session.motorName, 80, 'Motor Pengguna'),
    brand: VALID_BRANDS.includes(session.brand) ? session.brand : 'universal',
    category: VALID_CATEGORIES.includes(session.category) ? session.category : 'matic_injeksi',
    odometerKm: clamp(session.odometerKm, 0, 500000),
    oilAgeKm: clamp(session.oilAgeKm, 0, 50000),
    symptoms: session.symptoms
      .map((s) => trimStr(s, 80))
      .filter((s) => s.length > 0)
      .slice(0, 10),
    milCode: trimStr(session.milCode, 16, ''),
    topComponent: trimStr(session.topComponent, 80, 'Injektor BBM'),
    dateLabel: trimStr(session.dateLabel, 32, new Date().toLocaleDateString('id-ID')),
  };

  try {
    const ref = doc(db, 'users', uid, 'sessions', sessionId);
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        motorName: payload.motorName,
        brand: payload.brand,
        category: payload.category,
        odometerKm: payload.odometerKm,
        oilAgeKm: payload.oilAgeKm,
        symptoms: payload.symptoms,
        milCode: payload.milCode,
        topComponent: payload.topComponent,
        dateLabel: payload.dateLabel,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return { id: sessionId, ...payload };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCloudSession(uid: string, sessionId: string): Promise<void> {
  const safeId = sanitizeId(sessionId);
  const path = `users/${uid}/sessions/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'sessions', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

const VALID_FAMILIES: VehicleFamilyId[] = [
  'skutik_injeksi_110_125',
  'skutik_injeksi_150_160',
  'bebek_injeksi_115_125',
  'sport_injeksi_150_250',
  'karburator_100_150',
];
const VALID_SAFETY: SafetyLevel[] = ['NORMAL', 'CAUTION', 'WARNING', 'CRITICAL'];
const VALID_RATINGS: FeedbackRating[] = ['helpful', 'partial', 'wrong'];

export async function saveCloudDiagnosisRun(
  user: User,
  run: DiagnosisRunRecord
): Promise<void> {
  const uid = user.uid;
  const runId = sanitizeId(run.id);
  const path = `users/${uid}/runs/${runId}`;

  await ensureUserProfile(user);

  const payload = {
    ownerId: uid,
    sessionId: sanitizeId(run.sessionId),
    version: clamp(run.version, 1, 1000),
    motorFamilyId: VALID_FAMILIES.includes(run.motorFamilyId)
      ? run.motorFamilyId
      : 'skutik_injeksi_110_125',
    motorName: trimStr(run.motorName, 100, 'Motor Pengguna'),
    safetyLevel: VALID_SAFETY.includes(run.safetyLevel) ? run.safetyLevel : 'CAUTION',
    topComponent: trimStr(run.topComponent, 80, 'Pemeriksaan Umum'),
    summary: trimStr(run.summary, 420, 'Ringkasan sesi diagnosa'),
    symptoms: run.symptoms
      .map((s) => trimStr(s, 80))
      .filter((s) => s.length > 0)
      .slice(0, 12),
    candidateSummary: trimStr(run.candidateSummary, 300, ''),
    sourcesCount: clamp(run.sourcesCount, 0, 50),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'users', uid, 'runs', runId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function listCloudDiagnosisRuns(uid: string): Promise<DiagnosisRunRecord[]> {
  const path = `users/${uid}/runs`;
  try {
    const q = query(
      collection(db, 'users', uid, 'runs'),
      where('ownerId', '==', uid),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        const created = data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date().toISOString();
        return {
          id: d.id,
          sessionId: String(data.sessionId ?? ''),
          version: Number(data.version ?? 1),
          createdAt: created,
          motorFamilyId: VALID_FAMILIES.includes(data.motorFamilyId)
            ? data.motorFamilyId
            : 'skutik_injeksi_110_125',
          motorName: String(data.motorName ?? ''),
          safetyLevel: VALID_SAFETY.includes(data.safetyLevel) ? data.safetyLevel : 'CAUTION',
          topComponent: String(data.topComponent ?? ''),
          summary: String(data.summary ?? ''),
          symptoms: Array.isArray(data.symptoms) ? data.symptoms.map(String) : [],
          candidateSummary: String(data.candidateSummary ?? ''),
          sourcesCount: Number(data.sourcesCount ?? 0),
        };
      })
      .sort((a, b) => b.version - a.version);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCloudFeedback(
  user: User,
  fb: DiagnosisFeedbackRecord
): Promise<void> {
  const uid = user.uid;
  const fbId = sanitizeId(fb.id);
  const path = `users/${uid}/feedback/${fbId}`;

  await ensureUserProfile(user);

  const payload = {
    ownerId: uid,
    sessionId: sanitizeId(fb.sessionId),
    runId: sanitizeId(fb.runId),
    rating: VALID_RATINGS.includes(fb.rating) ? fb.rating : 'partial',
    actualCause: trimStr(fb.actualCause, 160, ''),
    note: trimStr(fb.note, 400, ''),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'users', uid, 'feedback', fbId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function listCloudFeedback(uid: string): Promise<DiagnosisFeedbackRecord[]> {
  const path = `users/${uid}/feedback`;
  try {
    const q = query(
      collection(db, 'users', uid, 'feedback'),
      where('ownerId', '==', uid),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const created = data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date().toISOString();
      return {
        id: d.id,
        sessionId: String(data.sessionId ?? ''),
        runId: String(data.runId ?? ''),
        rating: VALID_RATINGS.includes(data.rating) ? data.rating : 'partial',
        actualCause: String(data.actualCause ?? ''),
        note: String(data.note ?? ''),
        createdAt: created,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
