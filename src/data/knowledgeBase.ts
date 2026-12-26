import type {
  KnowledgeDocument,
  MotorCategory,
  SourceTier,
  VehicleFamilyId,
} from '../types/motolens.ts';

export const SOURCE_PRIORITY_TIERS: {
  tier: SourceTier;
  label: string;
  treatment: string;
  trustLevel: 'Tinggi' | 'Sedang' | 'Rendah';
}[] = [
  { tier: 1, label: 'Database internal tervalidasi', treatment: 'Langsung digunakan sebagai acuan', trustLevel: 'Tinggi' },
  { tier: 2, label: 'Manual servis resmi', treatment: 'Sumber teknis utama', trustLevel: 'Tinggi' },
  { tier: 3, label: 'Katalog suku cadang resmi', treatment: 'Referensi nomor & kecocokan komponen', trustLevel: 'Tinggi' },
  { tier: 4, label: 'Website produsen', treatment: 'Referensi spesifikasi resmi', trustLevel: 'Tinggi' },
  { tier: 5, label: 'Sumber teknis terpercaya', treatment: 'Pembanding & konteks pendukung', trustLevel: 'Sedang' },
  { tier: 6, label: 'Forum dan komunitas', treatment: 'Petunjuk tambahan, bukan fakta final', trustLevel: 'Rendah' },
];

export const INTERNAL_KNOWLEDGE_BASE: KnowledgeDocument[] = [
  {
    id: 'kb-fuel-pressure-efi',
    title: 'Pemeriksaan Tekanan Bahan Bakar Sistem Injeksi (EFI)',
    system: 'bahan_bakar',
    docType: 'batas_servis',
    excerpt:
      'Acuan umum tekanan fuel pump injeksi berada pada kisaran ±294 kPa (40–43 PSI) saat kontak ON/mesin hidup. Tekanan turun saat digas sering memicu brebet putaran atas atau tenaga hilang menanjak. Selalu cocokkan dengan buku manual servis varian motor.',
    applicableFamilies: [
      'skutik_injeksi_110_125',
      'skutik_injeksi_150_160',
      'bebek_injeksi_115_125',
      'sport_injeksi_150_250',
    ],
    applicableCategories: ['matic_injeksi', 'bebek_injeksi', 'sport_injeksi'],
    componentIds: ['fuel_pump_module', 'fuel_injector_assy'],
    symptomIds: ['brebet_atas', 'tarikan_berat', 'susah_hidup', 'mati_mendadak'],
    sourceName: 'Acuan Teknis Internal MotoLens',
    sourceTier: 1,
    verificationStatus: 'general_reference',
    updatedAt: '2026-12',
  },
  {
    id: 'kb-spark-plug-reading',
    title: 'Pembacaan Warna Elektroda & Celah Busi',
    system: 'pengapian',
    docType: 'prosedur_cek',
    excerpt:
      'Busi cokelat bata menandakan pembakaran cenderung normal. Hitam berjelaga kering mengindikasikan campuran bensin terlalu kaya atau filter udara kotor; hitam basah oli mengarah pada ring piston/seal klep; putih pucat menandakan campuran terlalu kurus atau overheat. Celah busi acuan umum 0,6–0,9 mm (cek manual varian).',
    applicableFamilies: [
      'skutik_injeksi_110_125',
      'skutik_injeksi_150_160',
      'bebek_injeksi_115_125',
      'sport_injeksi_150_250',
      'karburator_100_150',
    ],
    applicableCategories: ['matic_injeksi', 'bebek_injeksi', 'sport_injeksi', 'karburator'],
    componentIds: ['spark_plug', 'ignition_coil', 'air_filter'],
    symptomIds: ['brebet_atas', 'susah_hidup', 'boros_bbm', 'asap_putih'],
    sourceName: 'Acuan Teknis Internal MotoLens',
    sourceTier: 1,
    verificationStatus: 'general_reference',
    updatedAt: '2026-12',
  },
  {
    id: 'kb-battery-charging',
    title: 'Acuan Tegangan Aki Istirahat & Pengisian Kiprok',
    system: 'kelistrikan',
    docType: 'batas_servis',
    excerpt:
      'Acuan umum tegangan aki istirahat sehat berada di kisaran ±12,4–12,8 V. Di bawah ±12,0 V starter listrik melemah dan sistem injeksi bisa tidak stabil. Tegangan pengisian mesin menyala (putaran menengah) umumnya ±13,7–14,5 V; di atas 15 V berisiko merusak aki/ECU (wajib verifikasi manual servis).',
    applicableFamilies: [
      'skutik_injeksi_110_125',
      'skutik_injeksi_150_160',
      'bebek_injeksi_115_125',
      'sport_injeksi_150_250',
      'karburator_100_150',
    ],
    applicableCategories: ['matic_injeksi', 'bebek_injeksi', 'sport_injeksi', 'karburator'],
    componentIds: ['battery_ecu'],
    symptomIds: ['aki_tekor', 'starter_mati', 'susah_hidup', 'lampu_redup'],
    sourceName: 'Acuan Teknis Internal MotoLens',
    sourceTier: 1,
    verificationStatus: 'general_reference',
    updatedAt: '2026-12',
  },
  {
    id: 'kb-cvt-gredeg',
    title: 'Analisis Gredeg & Getaran CVT pada Tarikan Awal',
    system: 'transmisi_cvt',
    docType: 'prosedur_cek',
    excerpt:
      'Getaran atau bunyi gredeg di tarikan awal umumnya dipicu tumpukan debu kampas ganda pada mangkuk kopling, permukaan kampas mengeras, roller peyang, atau V-Belt retak/aus. Periksa ketebalan kampas, kondisi per sentrifugal, dan kelancaran pergerakan puli sekunder sebelum mengganti satu set.',
    applicableFamilies: ['skutik_injeksi_110_125', 'skutik_injeksi_150_160'],
    applicableCategories: ['matic_injeksi'],
    componentIds: ['cvt_unit'],
    symptomIds: ['cvt_gredeg', 'tarikan_berat', 'getaran_berlebih'],
    sourceName: 'Acuan Teknis Internal MotoLens',
    sourceTier: 1,
    verificationStatus: 'general_reference',
    updatedAt: '2026-12',
  },
  {
    id: 'kb-coolant-overheat',
    title: 'Pencegahan & Diagnosa Overheat Mesin Pendingin Cairan',
    system: 'pendinginan',
    docType: 'keselamatan',
    excerpt:
      'PERINGATAN: Jangan pernah membuka tutup radiator saat mesin panas karena uap bertekanan tinggi dapat menyebabkan luka bakar. Jika indikator suhu naik atau air mendidih, matikan mesin, tunggu dingin, lalu periksa level reservoir, kebocoran selang, kondisi tutup radiator, kipas, dan termostat.',
    applicableFamilies: ['skutik_injeksi_150_160', 'sport_injeksi_150_250'],
    applicableCategories: ['matic_injeksi', 'sport_injeksi'],
    componentIds: ['radiator_coolant', 'engine_oil'],
    symptomIds: ['mesin_overheat', 'mati_mendadak'],
    sourceName: 'Prosedur Keselamatan Internal MotoLens',
    sourceTier: 1,
    verificationStatus: 'general_reference',
    updatedAt: '2026-12',
  },
  {
    id: 'kb-throttle-idle-efi',
    title: 'Pembersihan Throttle Body, Sensor TPS/IACV & Idle Hunting',
    system: 'udara_mesin',
    docType: 'prosedur_cek',
    excerpt:
      'Langsam naik-turun atau mudah mati saat berhenti sering terkait kerak karbon di katup kupu-kupu throttle body, jalur idle air control kotor, atau kebocoran intake manifold. Gunakan cairan pembersih yang aman untuk lapisan pelumas/sensor dan lakukan reset/relearn idle bila diperlukan sesuai manual varian.',
    applicableFamilies: [
      'skutik_injeksi_110_125',
      'skutik_injeksi_150_160',
      'bebek_injeksi_115_125',
      'sport_injeksi_150_250',
    ],
    applicableCategories: ['matic_injeksi', 'bebek_injeksi', 'sport_injeksi'],
    componentIds: ['throttle_body', 'air_filter', 'o2_sensor'],
    symptomIds: ['idle_kasar', 'brebet_atas', 'boros_bbm', 'mati_mendadak'],
    sourceName: 'Acuan Teknis Internal MotoLens',
    sourceTier: 1,
    verificationStatus: 'general_reference',
    updatedAt: '2026-12',
  },
  {
    id: 'kb-carburetor-jets',
    title: 'Diagnosa Karburator: Spuyer, Pelampung & Kebocoran Intake',
    system: 'bahan_bakar',
    docType: 'prosedur_cek',
    excerpt:
      'Pada motor karburator, susah langsam menandakan pilot jet kotor atau setelan udara tidak tepat; brebet di putaran atas mengarah pada main jet tersumbat atau filter udara buntu; bensin banjir dari selang pembuangan mengindikasikan jarum pelampung aus atau kotoran mengganjal dudukan pelampung.',
    applicableFamilies: ['karburator_100_150'],
    applicableCategories: ['karburator'],
    componentIds: ['throttle_body', 'air_filter', 'spark_plug'],
    symptomIds: ['brebet_atas', 'idle_kasar', 'susah_hidup', 'boros_bbm'],
    sourceName: 'Acuan Teknis Internal MotoLens',
    sourceTier: 1,
    verificationStatus: 'general_reference',
    updatedAt: '2026-12',
  },
  {
    id: 'kb-oil-smoke-compression',
    title: 'Membedakan Asap Putih, Hitam, dan Suara Mesin Kasar',
    system: 'udara_mesin',
    docType: 'acuan_internal',
    excerpt:
      'Asap putih kebiruan tebal disertai bau oli terbakar dan berkurangnya volume oli mengarah pada keausan ring piston atau seal klep. Asap hitam pekat lebih mengarah pada pembakaran terlalu kaya bensin atau filter udara tersumbat. Konfirmasi keausan silinder dilakukan dengan uji kompresi basah vs kering.',
    applicableFamilies: [
      'skutik_injeksi_110_125',
      'skutik_injeksi_150_160',
      'bebek_injeksi_115_125',
      'sport_injeksi_150_250',
      'karburator_100_150',
    ],
    applicableCategories: ['matic_injeksi', 'bebek_injeksi', 'sport_injeksi', 'karburator'],
    componentIds: ['crank_piston', 'engine_oil', 'air_filter'],
    symptomIds: ['asap_putih', 'suara_kasar', 'tarikan_berat'],
    sourceName: 'Acuan Teknis Internal MotoLens',
    sourceTier: 1,
    verificationStatus: 'general_reference',
    updatedAt: '2026-12',
  },
  {
    id: 'kb-brake-hydraulics',
    title: 'Pemeriksaan Sistem Rem Hidrolik, Kampas & Minyak Rem',
    system: 'kelistrikan',
    docType: 'keselamatan',
    excerpt:
      'Ketebalan kampas rem minimal acuan umum sekitar 1,0–1,5 mm; minyak rem DOT 3/DOT 4 sebaiknya diganti tiap 20.000 km atau 2 tahun karena bersifat higroskopis (menyerap air) yang menurunkan titik didih. Rem blong atau selang bocor termasuk kondisi CRITICAL. Dilarang dikendarai sebelum diperbaiki.',
    applicableFamilies: [
      'skutik_injeksi_110_125',
      'skutik_injeksi_150_160',
      'bebek_injeksi_115_125',
      'sport_injeksi_150_250',
      'karburator_100_150',
    ],
    applicableCategories: ['matic_injeksi', 'bebek_injeksi', 'sport_injeksi', 'karburator'],
    componentIds: ['brake_system'],
    symptomIds: ['rem_blong_kurang_pakem'],
    sourceName: 'Acuan Teknis Internal MotoLens',
    sourceTier: 1,
    verificationStatus: 'general_reference',
    updatedAt: '2026-12',
  },
  {
    id: 'kb-abs-sensor-wheel',
    title: 'Diagnostik Dasar Sensor Kecepatan Roda & Modulator ABS',
    system: 'kelistrikan',
    docType: 'prosedur_cek',
    excerpt:
      'Lampu indikator ABS normalnya padam setelah motor berjalan di atas ±10 km/jam. Jika tetap menyala, periksa terlebih dahulu kebersihan cincin pulser (tone wheel), celah sensor ke pulser (acuan umum 0,5–1,5 mm), serta kabel sensor roda sebelum mencurigai modulator ABS.',
    applicableFamilies: ['skutik_injeksi_150_160', 'sport_injeksi_150_250'],
    applicableCategories: ['matic_injeksi', 'sport_injeksi'],
    componentIds: ['abs_system', 'brake_system'],
    symptomIds: ['lampu_abs_menyala'],
    sourceName: 'Acuan Teknis Internal MotoLens',
    sourceTier: 1,
    verificationStatus: 'general_reference',
    updatedAt: '2026-12',
  },
  {
    id: 'kb-smart-key-scu',
    title: 'Troubleshooting Sistem Smart Key / Keyless & Modul SCU',
    system: 'kelistrikan',
    docType: 'prosedur_cek',
    excerpt:
      'Kegagalan memutar kenop Smart Key paling sering disebabkan baterai remote FOB (CR2032) di bawah 2,7 V, aki motor di bawah 12,0 V, atau gangguan interferensi sinyal RF. Gunakan prosedur ID Tag darurat sesuai buku manual saat remote tidak terbaca.',
    applicableFamilies: [
      'skutik_injeksi_110_125',
      'skutik_injeksi_150_160',
      'sport_injeksi_150_250',
    ],
    applicableCategories: ['matic_injeksi', 'sport_injeksi'],
    componentIds: ['smart_key_immobilizer', 'battery_ecu'],
    symptomIds: ['smart_key_tidak_respon'],
    sourceName: 'Acuan Teknis Internal MotoLens',
    sourceTier: 1,
    verificationStatus: 'general_reference',
    updatedAt: '2026-12',
  },
  {
    id: 'kb-vva-actuator',
    title: 'Cara Kerja & Cek Aktuator VVA (Variable Valve Actuation)',
    system: 'udara_mesin',
    docType: 'prosedur_cek',
    excerpt:
      'Solenoid VVA mengaktifkan profil noken as putaran tinggi di atas ±6.000 RPM. Jika tenaga atas tertahan, periksa konektor 2-pin solenoid VVA, ukur resistansi koil (acuan umum 10–15 Ω), dan pastikan kondisi oli mesin bersih karena pin pengunci bergantung pada pelumasan.',
    applicableFamilies: ['skutik_injeksi_150_160', 'sport_injeksi_150_250'],
    applicableCategories: ['matic_injeksi', 'sport_injeksi'],
    componentIds: ['vva_actuator', 'engine_oil'],
    symptomIds: ['vva_ngempos_atas'],
    sourceName: 'Acuan Teknis Internal MotoLens',
    sourceTier: 1,
    verificationStatus: 'general_reference',
    updatedAt: '2026-12',
  },
];

export interface RetrievalParams {
  familyId?: VehicleFamilyId;
  category?: MotorCategory;
  componentId?: string | null;
  symptomIds?: string[];
  query?: string;
  limit?: number;
}

/**
 * Deterministic applicability-filtered RAG retriever (Blueprint §7).
 * Filters strictly by vehicle family / category before ranking text relevance.
 */
export function retrieveKnowledgeChunks(params: RetrievalParams): KnowledgeDocument[] {
  const {
    familyId,
    category,
    componentId,
    symptomIds = [],
    query = '',
    limit = 4,
  } = params;

  const q = query.trim().toLowerCase();
  const tokens = q.split(/[^a-z0-9]+/).filter((t) => t.length >= 2);

  const scored = INTERNAL_KNOWLEDGE_BASE.filter((doc) => {
    if (familyId && !doc.applicableFamilies.includes(familyId)) {
      return false;
    }
    if (!familyId && category && !doc.applicableCategories.includes(category)) {
      return false;
    }
    return true;
  }).map((doc) => {
    let score = 1;
    if (componentId && doc.componentIds.includes(componentId)) score += 4;
    symptomIds.forEach((sid) => {
      if (doc.symptomIds.includes(sid)) score += 2.5;
    });
    if (tokens.length > 0) {
      const titleLow = doc.title.toLowerCase();
      const excerptLow = doc.excerpt.toLowerCase();
      const systemLow = doc.system.toLowerCase();
      if (titleLow.includes(q)) score += 3;
      for (const tok of tokens) {
        if (titleLow.includes(tok)) score += 2;
        if (excerptLow.includes(tok)) score += 1;
        if (systemLow.includes(tok)) score += 1;
      }
    }
    return { doc, score };
  });

  return scored
    .filter((entry) => (tokens.length > 0 ? entry.score > 1 : true))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.doc);
}
