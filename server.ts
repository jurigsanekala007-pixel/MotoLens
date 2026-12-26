import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  evaluateSafety,
  mergeSafety,
  parseSymptomIntent,
} from './src/lib/safetyEngine.ts';
import { retrieveKnowledgeChunks } from './src/data/knowledgeBase.ts';
import { getVehicleFamilyById } from './src/data/vehicleFamilies.ts';
import { KnowledgeFileCache } from './knowledgeCache.ts';
import {
  clampText,
  classifyExternalSourceTier,
  isAllowedImageMime,
  sanitizeSafeWebUrl,
} from './src/lib/validation.ts';
import { getComponentById } from './src/data/motorData.ts';
import type {
  DiagnosisContract,
  DiagnosisCandidate,
  KnowledgeDocument,
  LikelihoodTier,
  MechanicMeasurements,
  SafetyAssessment,
  SafetyLevel,
  SourceProvenance,
  VehicleFamilyId,
} from './src/types/motolens.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '6mb' }));

// Safe baseline HTTP response headers (compatible with iframe preview)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), geolocation=(), microphone=(self)');
  next();
});

// Lightweight in-memory rate limiter for AI routes (20 requests / min / IP)
const aiRateBuckets = new Map<string, { count: number; resetAt: number }>();
function aiRateLimiter(req: express.Request, res: express.Response, next: express.NextFunction) {
  const now = Date.now();
  const windowMs = 60_000;
  const maxRequests = 20;
  const key = req.ip || 'unknown';
  const entry = aiRateBuckets.get(key);
  if (!entry || now > entry.resetAt) {
    aiRateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    if (aiRateBuckets.size > 500) {
      for (const [ip, b] of aiRateBuckets.entries()) {
        if (now > b.resetAt) aiRateBuckets.delete(ip);
      }
    }
    next();
    return;
  }
  if (entry.count >= maxRequests) {
    const retrySec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
    res.setHeader('Retry-After', String(retrySec));
    res.status(429).json({
      error: `Terlalu banyak permintaan AI. Mohon tunggu ${retrySec} detik sebelum mencoba lagi.`,
    });
    return;
  }
  entry.count += 1;
  next();
}

// Health check endpoint (no secrets exposed)
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'motolens-ai',
    timestamp: new Date().toISOString(),
  });
});

const PORT = Number(process.env.PORT) || 3000;
const knowledgeCache = new KnowledgeFileCache(
  path.resolve(__dirname, '.cache', 'knowledge-discover.json')
);

const VALID_COMPONENT_IDS = [
  'fuel_pump_module',
  'fuel_injector_assy',
  'throttle_body',
  'air_filter',
  'spark_plug',
  'ignition_coil',
  'crank_piston',
  'cvt_unit',
  'battery_ecu',
  'radiator_coolant',
  'o2_sensor',
  'engine_oil',
  'brake_system',
  'abs_system',
  'smart_key_immobilizer',
  'vva_actuator',
];

const VALID_LIKELIHOODS: LikelihoodTier[] = ['STRONG', 'MEDIUM', 'LOW', 'UNDETERMINED'];
const VALID_SAFETY_LEVELS: SafetyLevel[] = ['NORMAL', 'CAUTION', 'WARNING', 'CRITICAL'];
const VERIFICATION_DISCLAIMER =
  'Acuan umum bengkel — nilai torsi, celah, tekanan, dan tegangan wajib dikonfirmasi dengan buku manual servis sesuai varian motor.';

const VALID_FAMILY_IDS: VehicleFamilyId[] = [
  'skutik_injeksi_110_125',
  'skutik_injeksi_150_160',
  'bebek_injeksi_115_125',
  'sport_injeksi_150_250',
  'karburator_100_150',
];

function sanitizeMeasurements(raw: unknown): MechanicMeasurements | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  const cleaned: MechanicMeasurements = {
    batteryRestV: clampText(obj.batteryRestV, 12) || undefined,
    chargingV: clampText(obj.chargingV, 12) || undefined,
    fuelPressurePsi: clampText(obj.fuelPressurePsi, 12) || undefined,
    compressionPsi: clampText(obj.compressionPsi, 12) || undefined,
    coilPrimaryOhm: clampText(obj.coilPrimaryOhm, 12) || undefined,
    coilSecondaryKohm: clampText(obj.coilSecondaryKohm, 12) || undefined,
    dtcScanner: clampText(obj.dtcScanner, 40) || undefined,
  };
  return Object.values(cleaned).some(Boolean) ? cleaned : undefined;
}

function confidenceFromLikelihood(l: LikelihoodTier): 'Tinggi' | 'Sedang' | 'Rendah' {
  if (l === 'STRONG') return 'Tinggi';
  if (l === 'MEDIUM') return 'Sedang';
  return 'Rendah';
}

function buildInternalSources(chunks: KnowledgeDocument[]): SourceProvenance[] {
  return chunks.map((c, idx) => ({
    id: c.id || `internal_${idx}`,
    sourceName: c.sourceName,
    retrievedAt: new Date().toISOString(),
    applicableModel: c.applicableFamilies?.join(', ') || 'Acuan umum keluarga motor',
    sourceTier: c.sourceTier,
    trustLevel: c.verificationStatus === 'verified' ? 'Tinggi' : 'Sedang',
    verificationStatus: c.verificationStatus,
    licenseNote: 'Referensi internal/acuan umum',
    summary: clampText(c.title + (c.excerpt ? ': ' + c.excerpt : ''), 180),
  }));
}

function buildCandidateSources(chunks: KnowledgeDocument[], componentName: string): SourceProvenance[] {
  const lower = componentName.toLowerCase();
  const ranked = [...chunks].sort((a, b) => {
    const as = (a.title + ' ' + a.excerpt + ' ' + a.componentIds.join(' ')).toLowerCase().includes(lower) ? 1 : 0;
    const bs = (b.title + ' ' + b.excerpt + ' ' + b.componentIds.join(' ')).toLowerCase().includes(lower) ? 1 : 0;
    return bs - as || a.sourceTier - b.sourceTier;
  });
  return buildInternalSources(ranked.slice(0, 2));
}

function normalizeAiSafety(raw: unknown): SafetyAssessment | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const level = VALID_SAFETY_LEVELS.includes(obj.level as SafetyLevel)
    ? (obj.level as SafetyLevel)
    : 'CAUTION';
  const recMap: Record<SafetyLevel, SafetyAssessment['ride_recommendation']> = {
    NORMAL: 'safe_to_inspect',
    CAUTION: 'inspect_before_extended_use',
    WARNING: 'stop_riding_inspect',
    CRITICAL: 'turn_off_call_professional',
  };
  return {
    level,
    ride_recommendation: recMap[level],
    headline: clampText(obj.headline, 140) || 'Evaluasi Keselamatan',
    triggers: Array.isArray(obj.triggers)
      ? obj.triggers.slice(0, 4).map((t) => clampText(t, 160)).filter(Boolean)
      : [],
    escalation_required: level === 'CRITICAL' || level === 'WARNING' || Boolean(obj.escalation_required),
    safe_actions: Array.isArray(obj.safe_actions)
      ? obj.safe_actions.slice(0, 4).map((a) => clampText(a, 180)).filter(Boolean)
      : [],
  };
}

function createGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY belum dikonfigurasi pada server (Settings > Secrets).');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function getApiErrorStatus(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('API_KEY_INVALID') || raw.includes('GEMINI_API_KEY belum')) {
    return {
      status: 401,
      message: 'API key Gemini belum diatur atau tidak valid. Silakan periksa panel Settings > Secrets.',
    };
  }
  if (raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 403,
      message: 'Akses ke Gemini API ditolak. Periksa konfigurasi API key di Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'Kuota Gemini API sedang penuh atau fitur pencarian web memerlukan tier berbayar. Coba beberapa saat lagi atau periksa API key di Settings > Secrets.',
    };
  }
  return {
    status: 500,
    message: 'Gagal terhubung ke layanan AI Mekanik. Silakan coba beberapa saat lagi.',
  };
}

// Endpoint: Context-Aware AI Mekanik Chat with Server-Side Safety Hard Gate & Audience Mode
app.post('/api/mechanic-chat', aiRateLimiter, async (req, res) => {
  try {
    const body = req.body ?? {};
    const message = clampText(body.message, 1500);
    const imageBase64 = typeof body.imageBase64 === 'string' ? body.imageBase64 : '';
    const imageMimeType = typeof body.imageMimeType === 'string' ? body.imageMimeType : '';
    const context = body.context && typeof body.context === 'object' ? body.context : {};
    const history = Array.isArray(body.history) ? body.history : [];

    if (!message && !imageBase64) {
      res.status(400).json({ error: 'Pesan atau foto komponen tidak boleh kosong.' });
      return;
    }

    const audienceMode: 'owner' | 'mechanic' =
      context.audience_mode === 'mechanic' ? 'mechanic' : 'owner';
    const measurements = sanitizeMeasurements(context.mechanic_measurements);

    // Server-side deterministic Safety Gate BEFORE calling AI
    const ruleSafety = evaluateSafety({
      text: [
        message,
        ...(Array.isArray(context.selected_symptoms) ? context.selected_symptoms : []),
        ...(Array.isArray(context.sensory_findings) ? context.sensory_findings : []),
      ].join(' '),
      oilAgeKm: typeof context.oil_age_km === 'number' ? context.oil_age_km : 0,
      milCode: clampText(context.mil_code, 20),
      measurements,
    });

    const ai = createGeminiClient();

    const modeInstruction =
      audienceMode === 'mechanic'
        ? `MODE PENGGUNA: MEKANIK / TEKNISI.
Gunakan istilah teknis bengkel secara tepat, bahas diagnosis diferensial (bukti pendukung vs hal yang perlu disingkirkan), bacaan data ukur multimeter/scanner/kompresi bila tersedia, dan urutan uji yang efisien.`
        : `MODE PENGGUNA: PEMILIK MOTOR (AWAM).
Gunakan bahasa Indonesia sederhana, hindari jargon yang membingungkan tanpa penjelasan, fokus pada tingkat keamanan, pemeriksaan ringan yang aman, estimasi biaya, dan kapan harus ke bengkel.`;

    const safetyInstruction =
      ruleSafety.level === 'CRITICAL'
        ? `PERINGATAN KESELAMATAN KRITIS TERDETEKSI OLEH SISTEM SERVER: ${ruleSafety.triggers.join('; ')}.
WAJIB: JANGAN memberikan instruksi bongkar/perbaikan DIY pada komponen berisiko tersebut meskipun pengguna memintanya. Utamakan menyuruh pengguna mematikan kendaraan dengan aman dan menyerahkan penanganan ke teknisi profesional.`
        : ruleSafety.level === 'WARNING'
        ? `PERINGATAN KESELAMATAN AKTIF: ${ruleSafety.triggers.join('; ')}. Tekankan agar pengguna menghentikan penggunaan berlebih sampai diperiksa.`
        : '';

    const systemInstruction = `Kamu adalah AI Mekanik MotoLens di Indonesia.
Prinsip utama: AI bertugas menganalisis kemungkinan dan menjelaskan, bukan memvonis pasti satu komponen rusak hanya dari satu keluhan. Konfirmasi selalu melalui pemeriksaan fisik atau alat ukur.

${modeInstruction}
${safetyInstruction}

Aturan Anti-Halusinasi Spesifikasi:
- JANGAN mengarang nilai torsi, celah klep, tekanan bahan bakar, atau tegangan khusus varian motor tertentu.
- Jika menyebut kisaran angka umum (mis. aki istirahat ±12,4–12,6 V, pengisian ±13,7–14,2 V, tekanan fuel pump injeksi umumnya ±294 kPa / 40–43 PSI, celah busi umumnya 0,6–0,9 mm), SELALU nyatakan sebagai "acuan umum — cocokkan buku manual servis varian motor".

Aturan Respons:
1. Jawab dalam Bahasa Indonesia yang jelas dan jujur.
2. Jika ada foto komponen yang diunggah, jelaskan kondisi visual yang terlihat secara jujur dan ingatkan bahwa foto tidak bisa menggantikan pengukuran internal.
3. Jangan sebut persentase keyakinan palsu (mis. "92% rusak"). Gunakan bahasa "kemungkinan kuat / sedang / rendah / belum dapat ditentukan".
4. Isi "visual_action" dengan "target_component" HANYA dari daftar ID berikut:
   ${VALID_COMPONENT_IDS.join(', ')}
5. Pilih "switch_mode" dari: X_RAY, CUTAWAY, EXPLODED, ISOLATION.
6. Pilih "highlight_color" dari: CRITICAL, WARNING, HEALTHY, SELECTED.
7. Isi "safety" sesuai tingkat bahaya (NORMAL, CAUTION, WARNING, CRITICAL).
8. Sertakan "repair_guide" berisi alat, service_limit (berlabel acuan umum), estimated_cost_idr (perkiraan umum Indonesia), safety_warning, difficulty (Pemula/Menengah/Profesional), escalation_required, dan steps pemeriksaan aman.`;

    const recentHistory = history
      .slice(-6)
      .map((h: { role?: string; text?: string }) =>
        `${h.role === 'user' ? 'Pengguna' : 'AI Mekanik'}: ${clampText(h.text, 400)}`
      )
      .join('\n');

    const safeContext = {
      motor_model: clampText(context.motor_model, 120),
      fuel_system: clampText(context.fuel_system, 40),
      odometer_km: Number(context.odometer_km) || 0,
      oil_age_km: Number(context.oil_age_km) || 0,
      component_id: VALID_COMPONENT_IDS.includes(context.component_id) ? context.component_id : null,
      component_name: clampText(context.component_name, 80) || null,
      diagnosis_status: clampText(context.diagnosis_status, 20),
      active_view_mode: clampText(context.active_view_mode, 20),
      selected_symptoms: Array.isArray(context.selected_symptoms)
        ? context.selected_symptoms.slice(0, 12).map((s: unknown) => clampText(s, 80))
        : [],
      sensory_findings: Array.isArray(context.sensory_findings)
        ? context.sensory_findings.slice(0, 10).map((s: unknown) => clampText(s, 80))
        : [],
      mil_code: clampText(context.mil_code, 20) || null,
      troubleshooting_notes: Array.isArray(context.troubleshooting_notes)
        ? context.troubleshooting_notes.slice(0, 10).map((s: unknown) => clampText(s, 140))
        : [],
      audience_mode: audienceMode,
      server_safety_level: ruleSafety.level,
      mechanic_measurements: measurements,
    };

    const familyId = VALID_FAMILY_IDS.includes(context.vehicle_family_id)
      ? (context.vehicle_family_id as VehicleFamilyId)
      : undefined;
    const ragChunks = retrieveKnowledgeChunks({
      familyId,
      componentId: safeContext.component_id,
      query: `${message} ${safeContext.selected_symptoms.join(' ')}`,
      limit: 3,
    });
    const ragBlock =
      ragChunks.length > 0
        ? `\nReferensi Teknis Internal Terfilter (Acuan Umum):\n${ragChunks
            .map((c) => `- [${c.sourceName}] ${c.title}: ${c.excerpt}`)
            .join('\n')}\n`
        : '';

    const userPrompt = `Konteks Layar Visual Saat Ini:
${JSON.stringify(safeContext, null, 2)}
${ragBlock}
${recentHistory ? `Ringkasan Obrolan Sebelumnya:\n${recentHistory}\n\n` : ''}Pertanyaan Pengguna:
${message || 'Tolong analisa kondisi fisik komponen pada foto ini (dengan catatan keterbatasan foto) dan beri saran pemeriksaan.'}`;

    const hasImage =
      imageBase64.length > 0 &&
      imageBase64.length < 5_000_000 &&
      isAllowedImageMime(imageMimeType);

    const interactionInput = hasImage
      ? [
          {
            type: 'image' as const,
            mime_type: imageMimeType,
            data: imageBase64,
          },
          {
            type: 'text' as const,
            text: userPrompt,
          },
        ]
      : userPrompt;

    const interaction = await ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      input: interactionInput,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'minimal' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            reply_text: { type: 'string' },
            safety: {
              type: 'object',
              properties: {
                level: { type: 'string', enum: ['NORMAL', 'CAUTION', 'WARNING', 'CRITICAL'] },
                headline: { type: 'string' },
                triggers: { type: 'array', items: { type: 'string' } },
                escalation_required: { type: 'boolean' },
                safe_actions: { type: 'array', items: { type: 'string' } },
              },
              required: ['level', 'headline', 'escalation_required'],
            },
            visual_action: {
              type: 'object',
              properties: {
                target_component: { type: 'string' },
                switch_mode: { type: 'string', enum: ['X_RAY', 'CUTAWAY', 'EXPLODED', 'ISOLATION'] },
                camera_zoom: { type: 'number' },
                highlight_color: { type: 'string', enum: ['CRITICAL', 'WARNING', 'HEALTHY', 'SELECTED'] },
                trigger_animation: { type: 'string', enum: ['normal', 'fault'] },
                focus_reason: { type: 'string' },
              },
              required: ['target_component', 'switch_mode', 'highlight_color'],
            },
            repair_guide: {
              type: 'object',
              properties: {
                tools: { type: 'array', items: { type: 'string' } },
                service_limit: { type: 'string' },
                estimated_cost_idr: { type: 'string' },
                safety_warning: { type: 'string' },
                difficulty: { type: 'string', enum: ['Pemula', 'Menengah', 'Profesional'] },
                escalation_required: { type: 'boolean' },
                steps: { type: 'array', items: { type: 'string' } },
              },
              required: ['tools', 'service_limit', 'estimated_cost_idr', 'safety_warning', 'steps'],
            },
          },
          required: ['reply_text', 'visual_action'],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({ error: 'Respons kosong dari layanan AI.' });
      return;
    }

    const parsed = JSON.parse(rawText);
    if (
      parsed.visual_action?.target_component &&
      !VALID_COMPONENT_IDS.includes(parsed.visual_action.target_component)
    ) {
      parsed.visual_action.target_component =
        safeContext.component_id ?? 'fuel_injector_assy';
    }

    // Hard server-side safety merge (never let AI downgrade a server-detected hazard)
    const finalSafety = mergeSafety(ruleSafety, normalizeAiSafety(parsed.safety));
    parsed.safety = finalSafety;

    if (parsed.repair_guide && typeof parsed.repair_guide === 'object') {
      parsed.repair_guide.verification_note = VERIFICATION_DISCLAIMER;
      if (finalSafety.level === 'CRITICAL') {
        parsed.repair_guide.escalation_required = true;
        parsed.repair_guide.difficulty = 'Profesional';
        parsed.repair_guide.safety_warning = finalSafety.headline;
        parsed.repair_guide.steps = finalSafety.safe_actions;
      }
    }

    res.json(parsed);
  } catch (err) {
    const info = getApiErrorStatus(err);
    res.status(info.status).json({ error: info.message });
  }
});

// Endpoint: Symptom Interpreter + Safety Gate + 4-Tier Differential Diagnosis
app.post('/api/diagnose', aiRateLimiter, async (req, res) => {
  try {
    const body = req.body ?? {};
    const description = clampText(body.description, 1500);
    const motorModel = clampText(body.motorModel, 140) || 'Motor Umum';
    const milCode = clampText(body.milCode, 20);
    const audienceMode: 'owner' | 'mechanic' =
      body.audienceMode === 'mechanic' ? 'mechanic' : 'owner';
    const measurements = sanitizeMeasurements(body.measurements);

    if (!description) {
      res.status(400).json({ error: 'Deskripsi keluhan motor tidak boleh kosong.' });
      return;
    }

    const ruleSafety = evaluateSafety({
      text: description,
      milCode,
      measurements,
    });
    const baseInterpretation = parseSymptomIntent(description);

    const familyId = VALID_FAMILY_IDS.includes(body.vehicleFamilyId)
      ? (body.vehicleFamilyId as VehicleFamilyId)
      : undefined;
    const familyInfo = familyId ? getVehicleFamilyById(familyId) : null;
    const ragChunks = retrieveKnowledgeChunks({
      familyId,
      query: description,
      limit: 3,
    });
    const ragContextText =
      ragChunks.length > 0
        ? `\nReferensi Internal Terfilter (Acuan Umum):\n${ragChunks
            .map((c) => `- ${c.title}: ${c.excerpt}`)
            .join('\n')}\n`
        : '';

    const ai = createGeminiClient();

    const interaction = await ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      input: `Motor: ${motorModel}
Keluarga Model: ${familyInfo ? familyInfo.name : 'Umum'}
Mode Pengguna: ${audienceMode === 'mechanic' ? 'Mekanik' : 'Pemilik motor'}
Kode MIL/OBD2: ${milCode || 'Tidak ada'}
Pengukuran Mekanik: ${measurements ? JSON.stringify(measurements) : 'Tidak ada'}
Keluhan pengguna: ${description}
${ragContextText}
1. Ubah keluhan menjadi interpretasi terstruktur (symptoms, conditions, duration, severity, vehicle_state).
2. Evaluasi tingkat keselamatan (NORMAL, CAUTION, WARNING, CRITICAL).
3. Petakan ke maksimal 4 kandidat komponen penyebab dari daftar ID valid: ${VALID_COMPONENT_IDS.join(', ')}.
4. Gunakan klasifikasi likelihood: STRONG, MEDIUM, LOW, atau UNDETERMINED (tanpa persentase palsu).
5. Sertakan evidence_for (bukti pendukung), evidence_against (bukti yang belum sesuai / perlu disingkirkan), dan checks (pemeriksaan pembeda).
6. Tambahkan unresolved_questions (pertanyaan lanjutan penting yang belum terjawab pengguna).`,
      system_instruction: `Kamu adalah mesin diagnosa MotoLens AI.
Jangan langsung menetapkan satu komponen rusak hanya dari keluhan singkat.
Jangan mengarang angka spesifikasi khusus varian motor. Tandai kisaran teknis sebagai acuan umum.
${
  ruleSafety.level === 'CRITICAL'
    ? `PERINGATAN KRITIS: ${ruleSafety.triggers.join('; ')}. Utamakan keselamatan dan eskalasi ke bengkel profesional.`
    : ''
}`,
      generation_config: { thinking_level: 'minimal' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            summary: { type: 'string' },
            symptom_interpretation: {
              type: 'object',
              properties: {
                symptoms: { type: 'array', items: { type: 'string' } },
                conditions: { type: 'array', items: { type: 'string' } },
                duration: { type: 'string' },
                severity: { type: 'string' },
                vehicle_state: { type: 'string' },
              },
              required: ['symptoms', 'conditions', 'duration', 'severity', 'vehicle_state'],
            },
            safety: {
              type: 'object',
              properties: {
                level: { type: 'string', enum: ['NORMAL', 'CAUTION', 'WARNING', 'CRITICAL'] },
                headline: { type: 'string' },
                triggers: { type: 'array', items: { type: 'string' } },
                escalation_required: { type: 'boolean' },
                safe_actions: { type: 'array', items: { type: 'string' } },
              },
              required: ['level', 'headline', 'escalation_required'],
            },
            candidates: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  componentId: { type: 'string' },
                  status: { type: 'string', enum: ['CRITICAL', 'WARNING'] },
                  likelihood: { type: 'string', enum: ['STRONG', 'MEDIUM', 'LOW', 'UNDETERMINED'] },
                  reason: { type: 'string' },
                  evidence_for: { type: 'array', items: { type: 'string' } },
                  evidence_against: { type: 'array', items: { type: 'string' } },
                  checks: { type: 'array', items: { type: 'string' } },
                },
                required: ['componentId', 'status', 'likelihood', 'reason'],
              },
            },
            unresolved_questions: { type: 'array', items: { type: 'string' } },
            firstCheckTip: { type: 'string' },
          },
          required: ['summary', 'candidates', 'firstCheckTip'],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({ error: 'Respons kosong dari mesin diagnosa AI.' });
      return;
    }

    const parsed = JSON.parse(rawText);
    const finalSafety = mergeSafety(ruleSafety, normalizeAiSafety(parsed.safety));

    const cleanCandidates = Array.isArray(parsed.candidates)
      ? parsed.candidates
          .filter((c: { componentId?: string }) =>
            VALID_COMPONENT_IDS.includes(String(c.componentId))
          )
          .slice(0, 4)
          .map((c: Record<string, unknown>) => ({
            componentId: String(c.componentId),
            status: c.status === 'CRITICAL' ? 'CRITICAL' : 'WARNING',
            likelihood: VALID_LIKELIHOODS.includes(c.likelihood as LikelihoodTier)
              ? (c.likelihood as LikelihoodTier)
              : 'UNDETERMINED',
            reason: clampText(c.reason, 280),
            evidenceFor: Array.isArray(c.evidence_for)
              ? c.evidence_for.slice(0, 3).map((x) => clampText(x, 160)).filter(Boolean)
              : [],
            evidenceAgainst: Array.isArray(c.evidence_against)
              ? c.evidence_against.slice(0, 3).map((x) => clampText(x, 160)).filter(Boolean)
              : [],
            checks: Array.isArray(c.checks)
              ? c.checks.slice(0, 3).map((x) => clampText(x, 160)).filter(Boolean)
              : [],
          }))
      : [];

    const summary = clampText(parsed.summary, 420);
    const symptomInterpretation = parsed.symptom_interpretation ?? baseInterpretation;
    const unresolved = Array.isArray(parsed.unresolved_questions)
      ? parsed.unresolved_questions.slice(0, 4).map((q: unknown) => clampText(q, 160)).filter(Boolean)
      : [];
    const firstCheckTip =
      finalSafety.level === 'CRITICAL'
        ? finalSafety.safe_actions[0] || clampText(parsed.firstCheckTip, 260)
        : clampText(parsed.firstCheckTip, 260);
    const urgency: 'Rendah' | 'Sedang' | 'Tinggi' =
      finalSafety.level === 'CRITICAL' || finalSafety.level === 'WARNING'
        ? 'Tinggi'
        : finalSafety.level === 'CAUTION'
        ? 'Sedang'
        : 'Rendah';

    const vehicleMatch = {
      status: (familyId ? 'candidate' : 'unverified') as 'verified' | 'candidate' | 'unverified',
      familyId,
      familyName: familyInfo?.name,
      motorModel,
      year: clampText(body.year, 16) || undefined,
      variant: clampText(body.variant, 60) || undefined,
      note: familyId
        ? 'Dicocokkan ke keluarga model (bukan varian resmi tervalidasi). Konfirmasi tahun/varian terhadap manual servis.'
        : 'Keluarga model belum dikonfirmasi; hasil bersifat acuan umum.',
    };

    const internalSources = buildInternalSources(ragChunks);
    const hypotheses: DiagnosisCandidate[] = cleanCandidates.map((c: any) => {
      const comp = getComponentById(c.componentId);
      const name = comp?.name || c.componentId;
      return {
        ...c,
        componentName: name,
        confidenceLabel: confidenceFromLikelihood(c.likelihood),
        score: c.likelihood === 'STRONG' ? 5 : c.likelihood === 'MEDIUM' ? 3 : c.likelihood === 'LOW' ? 1.5 : 0.5,
        sources: buildCandidateSources(ragChunks, name),
        verificationStatus: 'general_reference' as const,
      };
    });

    const contract: DiagnosisContract = {
      diagnosis_id: `diag_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
      generated_at: new Date().toISOString(),
      vehicle_match: vehicleMatch,
      summary,
      urgency,
      safety: finalSafety,
      symptom_interpretation: symptomInterpretation,
      hypotheses,
      unresolved_questions: unresolved,
      first_check_tip: firstCheckTip,
      sources: internalSources,
      verification_note: VERIFICATION_DISCLAIMER,
      // backward-compatible fields consumed by existing UI
      candidates: hypotheses,
      unresolvedQuestions: unresolved,
      firstCheckTip,
    };

    res.json(contract);
  } catch (err) {
    const info = getApiErrorStatus(err);
    res.status(info.status).json({ error: info.message });
  }
});

// Endpoint: Dynamic AI Follow-up Interview (never repeats already answered questions)
app.post('/api/diagnosis/questions', aiRateLimiter, async (req, res) => {
  try {
    const body = req.body ?? {};
    const motorModel = clampText(body.motorModel, 140) || 'Motor Umum';
    const description = clampText(body.description, 1000);
    const symptoms = Array.isArray(body.symptoms)
      ? body.symptoms.slice(0, 12).map((s: unknown) => clampText(s, 80)).filter(Boolean)
      : [];
    const sensoryFindings = Array.isArray(body.sensoryFindings)
      ? body.sensoryFindings.slice(0, 10).map((s: unknown) => clampText(s, 80)).filter(Boolean)
      : [];
    const conditions = Array.isArray(body.conditions)
      ? body.conditions.slice(0, 8).map((s: unknown) => clampText(s, 60)).filter(Boolean)
      : [];
    const answered = Array.isArray(body.answered)
      ? body.answered.slice(0, 15).map((a: { question?: string; answer?: string }) => ({
          question: clampText(a?.question, 160),
          answer: clampText(a?.answer, 24),
        }))
      : [];
    const audienceMode: 'owner' | 'mechanic' =
      body.audienceMode === 'mechanic' ? 'mechanic' : 'owner';

    if (symptoms.length === 0 && sensoryFindings.length === 0 && !description) {
      res.status(400).json({ error: 'Pilih minimal satu gejala atau tulis keluhan terlebih dahulu.' });
      return;
    }

    const ai = createGeminiClient();

    const interaction = await ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      input: `Motor: ${motorModel}
Mode pengguna: ${audienceMode === 'mechanic' ? 'Mekanik (boleh istilah teknis/uji alat)' : 'Pemilik motor (bahasa sederhana, mudah diamati tanpa bongkar)'}
Gejala dipilih: ${symptoms.join(', ') || '-'}
Temuan fisik (bunyi/asap/busi): ${sensoryFindings.join(', ') || '-'}
Kondisi kejadian: ${conditions.join(', ') || '-'}
Deskripsi tambahan: ${description || '-'}
Pertanyaan yang SUDAH dijawab (JANGAN ulangi):
${answered.length > 0 ? answered.map((a: { question: string; answer: string }) => `- ${a.question} => ${a.answer}`).join('\n') : '(Belum ada)'}

Buat tepat 3 pertanyaan lanjutan Ya/Tidak yang paling membantu membedakan penyebab kerusakan.`,
      system_instruction:
        'Kamu adalah pewawancara diagnosa MotoLens AI. Buat pertanyaan singkat, tajam, relevan, bisa dijawab dengan Ya, Tidak, atau Tidak tahu. Jangan pernah mengulang pertanyaan yang sudah dijawab. Pilih target_component dari ID valid jika relevan.',
      generation_config: { thinking_level: 'minimal' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            questions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  question: { type: 'string' },
                  detail: { type: 'string' },
                  purpose: { type: 'string' },
                  targetComponentId: { type: 'string' },
                },
                required: ['question', 'detail', 'purpose'],
              },
            },
          },
          required: ['questions'],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({ error: 'Respons kosong dari generator pertanyaan AI.' });
      return;
    }

    const parsed = JSON.parse(rawText);
    const questions = Array.isArray(parsed.questions)
      ? parsed.questions.slice(0, 4).map((q: Record<string, unknown>, idx: number) => ({
          id: `dyn_${Date.now()}_${idx}`,
          question: clampText(q.question, 180),
          detail: clampText(q.detail, 220),
          purpose: clampText(q.purpose, 140),
          targetComponentId: VALID_COMPONENT_IDS.includes(String(q.targetComponentId))
            ? String(q.targetComponentId)
            : undefined,
        }))
      : [];

    res.json({ questions });
  } catch (err) {
    const info = getApiErrorStatus(err);
    res.status(info.status).json({ error: info.message });
  }
});

// Endpoint: External Data Discovery with Google Search Grounding & Provenance Separation
app.post('/api/knowledge/discover', aiRateLimiter, async (req, res) => {
  try {
    const body = req.body ?? {};
    const searchQuery = clampText(body.query, 240);
    const vehicleModel = clampText(body.vehicleModel, 120) || 'Sepeda Motor Umum';
    const familyId = VALID_FAMILY_IDS.includes(body.familyId)
      ? (body.familyId as VehicleFamilyId)
      : undefined;

    if (searchQuery.length < 3) {
      res.status(400).json({ error: 'Kata kunci pencarian minimal 3 karakter.' });
      return;
    }

    const forceRefresh = body.refresh === true;
    if (!forceRefresh) {
      const cached = knowledgeCache.get(vehicleModel, searchQuery);
      if (cached) {
        res.json({
          ...cached,
          cached: true,
        });
        return;
      }
    }

    const ai = createGeminiClient();

    const interaction = await ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      input: `Cari referensi teknis tepercaya (diutamakan manual servis resmi, katalog suku cadang, situs produsen, atau media teknis otomotif Indonesia) untuk:
Kendaraan: ${vehicleModel}
Topik: ${searchQuery}

Ringkas fakta teknis yang ditemukan dalam Bahasa Indonesia secara singkat (maksimal 5 poin). Pisahkan jelas bila ada informasi yang belum pasti atau berbeda antar varian/tahun. Jangan mengarang angka spesifikasi.`,
      system_instruction:
        'Kamu adalah asisten riset teknis kendaraan roda dua. Berikan ringkasan objektif berbasis hasil pencarian web. Ingatkan pengguna untuk memverifikasi nilai torsi/celah/tekanan terhadap buku manual servis sesuai tahun dan varian motor.',
      tools: [{ type: 'google_search' }],
      generation_config: { thinking_level: 'minimal' },
      store: false,
    });

    const summaryText = clampText(interaction.output_text, 2200) || 'Tidak ada ringkasan ditemukan.';
    const retrievedAt = new Date().toISOString();
    const seenUrls = new Set<string>();
    const candidates: SourceProvenance[] = [];

    for (const step of interaction.steps ?? []) {
      if (step.type === 'model_output') {
        for (const block of step.content ?? []) {
          if (block.type === 'text') {
            for (const ann of block.annotations ?? []) {
              if (ann.type === 'url_citation' && ann.url) {
                const safeUrl = sanitizeSafeWebUrl(ann.url);
                if (!safeUrl || seenUrls.has(safeUrl)) continue;
                seenUrls.add(safeUrl);

                const host = new URL(safeUrl).hostname.replace(/^www\./, '');
                const title = clampText(ann.title, 120) || host;
                const { sourceTier, trustLevel } = classifyExternalSourceTier(safeUrl, title);

                candidates.push({
                  id: `ext_${Date.now()}_${candidates.length}`,
                  sourceName: title,
                  url: safeUrl,
                  retrievedAt,
                  applicableModel: vehicleModel,
                  sourceTier,
                  trustLevel,
                  verificationStatus: 'candidate',
                  licenseNote: 'Referensi web eksternal — cek hak cipta & ketentuan situs asal',
                  summary: `Sumber eksternal (${host}) — belum diverifikasi otomatis ke database utama.`,
                });
              }
            }
          }
        }
      }
    }

    candidates.sort((a, b) => a.sourceTier - b.sourceTier);

    const internalMatches = retrieveKnowledgeChunks({
      familyId,
      query: searchQuery,
      limit: 3,
    });

    const payload = {
      query: searchQuery,
      vehicleModel,
      retrievedAt,
      summary: summaryText,
      candidates: candidates.slice(0, 8),
      internalMatches,
      disclaimer:
        'Hasil pencarian eksternal disimpan sebagai KANDIDAT DATA dan tidak otomatis menggantikan referensi internal sebelum diverifikasi.',
    };

    knowledgeCache.set(vehicleModel, searchQuery, payload);

    res.json({
      ...payload,
      cached: false,
    });
  } catch (err) {
    const info = getApiErrorStatus(err);
    res.status(info.status).json({ error: info.message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MotoLens AI server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start MotoLens AI server:', err);
  process.exit(1);
});
