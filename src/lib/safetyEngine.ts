import type {
  LikelihoodTier,
  MechanicMeasurements,
  SafetyAssessment,
  SafetyLevel,
  SymptomInterpretation,
} from '../types/motolens.ts';

export const SAFETY_RANK: Record<SafetyLevel, number> = {
  NORMAL: 0,
  CAUTION: 1,
  WARNING: 2,
  CRITICAL: 3,
};

export const LIKELIHOOD_LABEL: Record<LikelihoodTier, string> = {
  STRONG: 'Kemungkinan kuat',
  MEDIUM: 'Kemungkinan sedang',
  LOW: 'Kemungkinan rendah',
  UNDETERMINED: 'Belum dapat ditentukan',
};

export const RIDE_RECOMMENDATION_LABEL: Record<SafetyAssessment['ride_recommendation'], string> = {
  safe_to_inspect: 'Aman dilanjutkan pemeriksaan ringan',
  inspect_before_extended_use: 'Batasi penggunaan sampai diperiksa',
  stop_riding_inspect: 'Hentikan penggunaan sampai diperiksa teknisi',
  turn_off_call_professional: 'Matikan kendaraan dengan aman & hubungi bengkel profesional',
};

interface EvaluateSafetyInput {
  text?: string;
  symptomIds?: string[];
  sensoryIds?: string[];
  oilAgeKm?: number;
  milCode?: string;
  measurements?: MechanicMeasurements;
}

const CRITICAL_PATTERNS: { regex: RegExp; reason: string }[] = [
  {
    regex: /rem\s*(blong|gagal|ngempos|los|gak\s*pakem|tidak\s*pakem|macet|jebol|bocor)|master\s*rem\s*bocor|kaliper\s*macet/i,
    reason: 'Indikasi kegagalan sistem pengereman',
  },
  {
    regex: /(bocor|rembes|netes|banjir)\s*(bensin|bbm|bahan\s*bakar)|bau\s*bensin\s*(menyengat|kuat)|selang\s*bensin\s*(retak|bocor|lepas)/i,
    reason: 'Risiko kebocoran bahan bakar / mudah terbakar',
  },
  {
    regex: /kebakaran|terbakar|api\s*keluar|asap\s*(kabel|listrik|gosong|hitam\s*dari\s*bodi)|bau\s*(gosong|kabel\s*terbakar|hangus)|korslet(ing)?\s*(parah|berasap|nyala)/i,
    reason: 'Indikasi korsleting listrik berat atau kebakaran',
  },
  {
    regex: /kemudi\s*(macet|terkunci|tidak\s*terkendali)|stang\s*(terkunci|patah|oleng\s*parah)|rangka\s*(patah|retak|keropos\s*parah)|roda\s*(copot|lepas|patah)/i,
    reason: 'Indikasi kerusakan kemudi, rangka, atau roda kritis',
  },
  {
    regex: /tegangan\s*tinggi|baterai\s*(listrik|ev)\s*(kembung|panas|asap)|overheat\s*(parah|asap|mendidih|mati)/i,
    reason: 'Indikasi bahaya termal atau komponen bertegangan tinggi',
  },
];

const WARNING_PATTERNS: { regex: RegExp; reason: string }[] = [
  {
    regex: /rem\s*(berdecit|bunyi|kurang\s*gigit|berat)/i,
    reason: 'Performa rem berpotensi menurun — segera periksa kanvas/minyak rem',
  },
  {
    regex: /overheat|panas\s*(berlebih|ekstrem)|kipas\s*(radiator\s*)?mati|coolant\s*(habis|mendidih)|indikator\s*suhu\s*nyala/i,
    reason: 'Risiko overheat serius yang dapat merusak komponen dalam mesin',
  },
  {
    regex: /mati\s*mendadak|mogok\s*di\s*jalan/i,
    reason: 'Mesin mati mendadak berisiko membahayakan saat berkendara',
  },
  {
    regex: /asap\s*(putih\s*tebal|biru|kebiruan)/i,
    reason: 'Oli berpotensi ikut terbakar atau habis — hindari perjalanan jauh',
  },
  {
    regex: /ban\s*(bocor|gundul|benjol)|velg\s*(penyok|oleng)|komstir\s*(oblak|goyang)/i,
    reason: 'Stabilitas dan traksi berkendara berpotensi terganggu',
  },
];

export function evaluateSafety(input: EvaluateSafetyInput): SafetyAssessment {
  const combinedText = (input.text ?? '').trim();
  const symptomIds = input.symptomIds ?? [];
  const sensoryIds = input.sensoryIds ?? [];
  const oilAgeKm = input.oilAgeKm ?? 0;
  const milCode = (input.milCode ?? '').trim();
  const m = input.measurements;

  const criticalTriggers: string[] = [];
  const warningTriggers: string[] = [];
  const cautionTriggers: string[] = [];

  for (const rule of CRITICAL_PATTERNS) {
    if (rule.regex.test(combinedText)) {
      criticalTriggers.push(rule.reason);
    }
  }

  for (const rule of WARNING_PATTERNS) {
    if (rule.regex.test(combinedText)) {
      warningTriggers.push(rule.reason);
    }
  }

  if (symptomIds.includes('overheat')) {
    warningTriggers.push('Gejala mesin cepat panas / indikator suhu aktif');
  }
  if (symptomIds.includes('mati_mendadak')) {
    warningTriggers.push('Gejala mesin mati mendadak berisiko saat di jalan');
  }
  if (symptomIds.includes('oli_cepat_habis')) {
    warningTriggers.push('Oli mesin cepat berkurang (risiko pelumasan kurang / macet)');
  }
  if (symptomIds.includes('karburator_banjir')) {
    criticalTriggers.push('Kebocoran/banjir bahan bakar — berisiko terbakar bila terkena percikan panas');
  }

  if (sensoryIds.includes('asap_putih_tebal') || sensoryIds.includes('asap_kebiruan')) {
    warningTriggers.push('Asap knalpot pekat/kebiruan menandakan oli masuk ruang bakar');
  }
  if (sensoryIds.includes('suara_ngorok_bawah')) {
    warningTriggers.push('Bunyi kasar/ngorok area bawah (risiko kerusakan laher kruk as/gardan)');
  }
  if (sensoryIds.includes('busi_putih_pucat')) {
    cautionTriggers.push('Indikasi campuran terlalu kurus / suhu ruang bakar tinggi');
  }

  // Evaluate quantitative Mechanic Mode measurements when provided
  if (m) {
    const charging = Number(m.chargingV);
    if (Number.isFinite(charging) && charging > 0) {
      if (charging >= 15.2) {
        warningTriggers.push(`Tegangan pengisian ${charging} V terdeteksi overcharge (berisiko merusak aki/ECU)`);
      } else if (charging < 13.0) {
        cautionTriggers.push(`Tegangan pengisian ${charging} V di bawah acuan umum`);
      }
    }
    const batt = Number(m.batteryRestV);
    if (Number.isFinite(batt) && batt > 0 && batt < 12.0) {
      cautionTriggers.push(`Tegangan aki istirahat ${batt} V tergolong lemah`);
    }
    const fuelPsi = Number(m.fuelPressurePsi);
    if (Number.isFinite(fuelPsi) && fuelPsi > 0 && fuelPsi < 36) {
      cautionTriggers.push(`Tekanan pompa bahan bakar ${fuelPsi} PSI di bawah acuan umum`);
    }
    const compPsi = Number(m.compressionPsi);
    if (Number.isFinite(compPsi) && compPsi > 0 && compPsi < 110) {
      warningTriggers.push(`Kompresi mesin rendah (${compPsi} PSI) — perlu inspeksi mekanik`);
    }
  }

  if (symptomIds.length > 0 && cautionTriggers.length === 0 && warningTriggers.length === 0 && criticalTriggers.length === 0) {
    cautionTriggers.push('Terdapat gejala operasional yang perlu diperiksa sebelum perjalanan jauh');
  }
  if (oilAgeKm >= 4000) {
    warningTriggers.push(`Usia oli sudah ${oilAgeKm.toLocaleString('id-ID')} km (melewati batas ganti umum)`);
  } else if (oilAgeKm >= 3000) {
    cautionTriggers.push(`Usia oli mencapai ${oilAgeKm.toLocaleString('id-ID')} km`);
  }
  if (milCode) {
    cautionTriggers.push(`Indikator MIL / kode kesalahan ${milCode.toUpperCase()} terdeteksi`);
  }

  const dedupe = (arr: string[]) => Array.from(new Set(arr));

  if (criticalTriggers.length > 0) {
    return {
      level: 'CRITICAL',
      ride_recommendation: 'turn_off_call_professional',
      headline: 'Bahaya Kritis Terdeteksi — Jangan Kendarai Motor',
      triggers: dedupe(criticalTriggers),
      escalation_required: true,
      safe_actions: [
        'Tepikan dan matikan mesin serta kunci kontak di area aman.',
        'Jauhkan dari percikan api atau sumber panas bila ada bau/tetesan bensin atau asap.',
        'Jangan memaksa bongkar sendiri area rem, bensin bertekanan, kemudi, atau kelistrikan berat — hubungi bengkel profesional atau layanan derek.',
      ],
    };
  }

  if (warningTriggers.length > 0) {
    return {
      level: 'WARNING',
      ride_recommendation: 'stop_riding_inspect',
      headline: 'Peringatan Keselamatan — Hentikan Pemakaian Sampai Diperiksa',
      triggers: dedupe(warningTriggers),
      escalation_required: true,
      safe_actions: [
        'Hindari perjalanan jarak jauh atau kecepatan tinggi.',
        'Tunggu mesin dingin sebelum memeriksa area radiator, oli, atau pengereman.',
        'Bawa ke teknisi terpercaya untuk pengecekan alat ukur bila gejala tetap muncul.',
      ],
    };
  }

  if (cautionTriggers.length > 0) {
    return {
      level: 'CAUTION',
      ride_recommendation: 'inspect_before_extended_use',
      headline: 'Perlu Perhatian — Periksa Sebelum Perjalanan Jauh',
      triggers: dedupe(cautionTriggers),
      escalation_required: false,
      safe_actions: [
        'Batasi penggunaan agresif hingga akar masalah terkonfirmasi.',
        'Lakukan pemeriksaan bertahap sesuai panduan sebelum mengganti suku cadang.',
      ],
    };
  }

  return {
    level: 'NORMAL',
    ride_recommendation: 'safe_to_inspect',
    headline: 'Tidak Ada Indikasi Bahaya Kritis',
    triggers: [],
    escalation_required: false,
    safe_actions: [
      'Pilih gejala, kode MIL, atau hasil pemeriksaan untuk memulai diagnosa terpandu.',
    ],
  };
}

export function mergeSafety(a: SafetyAssessment, b?: SafetyAssessment | null): SafetyAssessment {
  if (!b) return a;
  if (SAFETY_RANK[b.level] > SAFETY_RANK[a.level]) return b;
  if (SAFETY_RANK[b.level] === SAFETY_RANK[a.level]) {
    return {
      ...a,
      triggers: Array.from(new Set([...a.triggers, ...b.triggers])),
      safe_actions: Array.from(new Set([...a.safe_actions, ...b.safe_actions])).slice(0, 4),
      escalation_required: a.escalation_required || b.escalation_required,
    };
  }
  return a;
}

export function parseSymptomIntent(text: string): SymptomInterpretation {
  const lower = text.toLowerCase();
  const symptoms: string[] = [];
  const conditions: string[] = [];

  if (/brebet|tersendat|ndut/.test(lower)) symptoms.push('engine_misfire_or_bogging');
  if (/gredek|bergetar\s*awal/.test(lower)) symptoms.push('cvt_shudder_takeoff');
  if (/susah\s*hidup|sulit\s*starter|tidak\s*mau\s*hidup|mogok/.test(lower)) symptoms.push('hard_start_or_no_start');
  if (/ngempos|tenaga\s*hilang|berat/.test(lower)) symptoms.push('power_loss_under_load');
  if (/mati\s*mendadak/.test(lower)) symptoms.push('sudden_stall');
  if (/panas|overheat/.test(lower)) symptoms.push('overheating');
  if (/asap/.test(lower)) symptoms.push('abnormal_exhaust_smoke');
  if (/boros/.test(lower)) symptoms.push('excessive_fuel_consumption');
  if (/bunyi|suara|klotok|tek-tek|kasar|ngorok/.test(lower)) symptoms.push('abnormal_engine_noise');
  if (/rem/.test(lower)) symptoms.push('brake_system_issue');
  if (/bocor|banjir|bau\s*bensin/.test(lower)) symptoms.push('fuel_leak_or_overflow');

  if (/pagi|dingin/.test(lower)) conditions.push('cold_start');
  if (/panas|macet/.test(lower)) conditions.push('hot_engine_or_traffic');
  if (/tanjak|bonceng|beban/.test(lower)) conditions.push('under_load_uphill');
  if (/digas|gas\s*awal|akselerasi|angkatan/.test(lower)) conditions.push('under_acceleration');
  if (/putaran\s*atas|rpm\s*tinggi|ngebut/.test(lower)) conditions.push('high_rpm');
  if (/langsam|idle|stasioner/.test(lower)) conditions.push('at_idle');
  if (/hujan|basah|genangan/.test(lower)) conditions.push('wet_conditions');

  let duration = 'belum disebutkan';
  if (/baru\s*saja|tadi|barusan/.test(lower)) duration = 'baru terjadi';
  else if (/minggu|bulan|lama|sering/.test(lower)) duration = 'berulang / jangka panjang';
  else if (/hari|kemarin/.test(lower)) duration = 'beberapa hari terakhir';

  let severity = 'sedang';
  if (/parah|blong|mogok|mati\s*total|kebakar|bocor\s*deras/.test(lower)) severity = 'tinggi';
  else if (/kadang|ringan|sedikit/.test(lower)) severity = 'ringan–sedang';

  let vehicle_state = 'belum dapat dipastikan';
  if (/tidak\s*mau\s*hidup|mati\s*total|mogok/.test(lower)) vehicle_state = 'mesin tidak menyala';
  else if (/mati\s*mendadak/.test(lower)) vehicle_state = 'menyala lalu mati';
  else if (/hidup|jalan|digas|tarikan|brebet|gredek/.test(lower)) vehicle_state = 'mesin menyala';

  return {
    symptoms: symptoms.length > 0 ? symptoms : ['general_unclassified_symptom'],
    conditions: conditions.length > 0 ? conditions : ['unspecified_condition'],
    duration,
    severity,
    vehicle_state,
  };
}

export interface MeasurementEvidence {
  componentId: string;
  polarity: 'for' | 'against';
  scoreDelta: number;
  note: string;
}

export function evaluateMechanicMeasurements(m?: MechanicMeasurements): MeasurementEvidence[] {
  if (!m) return [];
  const findings: MeasurementEvidence[] = [];

  const batt = Number(m.batteryRestV);
  if (Number.isFinite(batt) && batt > 0) {
    if (batt < 12.2) {
      findings.push({
        componentId: 'battery_ecu',
        polarity: 'for',
        scoreDelta: 4,
        note: `Ukur multimeter: aki istirahat ${batt} V (di bawah acuan umum 12,4–12,6 V).`,
      });
    } else if (batt >= 12.4 && batt <= 13.0) {
      findings.push({
        componentId: 'battery_ecu',
        polarity: 'against',
        scoreDelta: -2.5,
        note: `Ukur multimeter: aki istirahat ${batt} V (sesuai rentang normal umum).`,
      });
    }
  }

  const charging = Number(m.chargingV);
  if (Number.isFinite(charging) && charging > 0) {
    if (charging < 13.2 || charging > 14.9) {
      findings.push({
        componentId: 'battery_ecu',
        polarity: 'for',
        scoreDelta: 3.5,
        note: `Tegangan pengisian ${charging} V di luar acuan umum (± 13,7–14,2 V).`,
      });
    } else {
      findings.push({
        componentId: 'battery_ecu',
        polarity: 'against',
        scoreDelta: -1.5,
        note: `Tegangan pengisian ${charging} V dalam batas acuan umum.`,
      });
    }
  }

  const fuelPsi = Number(m.fuelPressurePsi);
  if (Number.isFinite(fuelPsi) && fuelPsi > 0) {
    if (fuelPsi < 38) {
      findings.push({
        componentId: 'fuel_pump_module',
        polarity: 'for',
        scoreDelta: 5,
        note: `Fuel pressure gauge: ${fuelPsi} PSI (rendah; acuan umum injeksi ± 40–43 PSI).`,
      });
    } else if (fuelPsi >= 40 && fuelPsi <= 46) {
      findings.push({
        componentId: 'fuel_pump_module',
        polarity: 'against',
        scoreDelta: -3.5,
        note: `Fuel pressure gauge: ${fuelPsi} PSI (normal terhadap acuan umum).`,
      });
    }
  }

  const compPsi = Number(m.compressionPsi);
  if (Number.isFinite(compPsi) && compPsi > 0) {
    if (compPsi < 115) {
      findings.push({
        componentId: 'crank_piston',
        polarity: 'for',
        scoreDelta: 4.5,
        note: `Tes kompresi: ${compPsi} PSI (rendah — cek ring piston, klep, atau paking head).`,
      });
    } else if (compPsi >= 135) {
      findings.push({
        componentId: 'crank_piston',
        polarity: 'against',
        scoreDelta: -2.5,
        note: `Tes kompresi: ${compPsi} PSI (padat / cenderung baik).`,
      });
    }
  }

  const coilPri = Number(m.coilPrimaryOhm);
  if (Number.isFinite(coilPri) && coilPri > 0) {
    if (coilPri < 0.7 || coilPri > 4.2) {
      findings.push({
        componentId: 'ignition_coil',
        polarity: 'for',
        scoreDelta: 3.5,
        note: `Resistansi primer koil ${coilPri} Ω di luar acuan umum (± 1–3 Ω).`,
      });
    } else {
      findings.push({
        componentId: 'ignition_coil',
        polarity: 'against',
        scoreDelta: -1.5,
        note: `Resistansi primer koil ${coilPri} Ω dalam rentang acuan umum.`,
      });
    }
  }

  const coilSec = Number(m.coilSecondaryKohm);
  if (Number.isFinite(coilSec) && coilSec > 0) {
    if (coilSec < 6 || coilSec > 20) {
      findings.push({
        componentId: 'ignition_coil',
        polarity: 'for',
        scoreDelta: 3.5,
        note: `Resistansi sekunder koil ${coilSec} kΩ di luar acuan umum (± 8–12 kΩ).`,
      });
    } else {
      findings.push({
        componentId: 'ignition_coil',
        polarity: 'against',
        scoreDelta: -1.5,
        note: `Resistansi sekunder koil ${coilSec} kΩ dalam rentang acuan umum.`,
      });
    }
  }

  return findings;
}
