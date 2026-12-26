import type {
  MotorCategory,
  VehicleFamilyId,
  VisualAssetResolution,
} from '../types/motolens.ts';
import { VISUAL_ASSETS, getPartImage } from './visualAssets.ts';

const COMPONENT_SPECIFIC_IMAGES = new Set([
  'fuel_injector_assy',
  'fuel_pump_module',
  'spark_plug',
  'ignition_coil',
  'cvt_unit',
]);

/**
 * Visual Asset Resolver (Blueprint §9).
 * Priority order:
 * 1. Verified technical diagram for exact model/variant (not bundled yet -> reserved slot)
 * 2. Internal component illustration matched to part type
 * 3. Family-matched schematic / cutaway / X-ray view
 * 4. Conceptual AI illustration (clearly labeled, never disguised as OEM photo)
 */
export function resolveVisualAsset(params: {
  componentId: string;
  category?: MotorCategory;
  familyId?: VehicleFamilyId;
  variantConfirmed?: boolean;
}): VisualAssetResolution {
  const { componentId, category, familyId, variantConfirmed } = params;
  const src = getPartImage(componentId, category);

  // Karburator override when viewing throttle body slot
  if (category === 'karburator' && componentId === 'throttle_body') {
    return {
      src: VISUAL_ASSETS.motoKarbuCutaway,
      tier: 'family_schematic',
      badgeLabel: 'Ilustrasi Konseptual · Skema Keluarga',
      matchLabel: variantConfirmed
        ? 'Keluarga karburator (non-foto resmi varian)'
        : 'Acuan umum karburator',
      sourceNote: 'Aset visual internal MotoLens — bukan katalog suku cadang resmi pabrikan.',
      licenseNote: 'Aset konseptual internal',
      isConceptual: true,
    };
  }

  if (COMPONENT_SPECIFIC_IMAGES.has(componentId)) {
    return {
      src,
      tier: 'internal_component',
      badgeLabel: 'Ilustrasi Konseptual · Komponen Internal',
      matchLabel: familyId
        ? `Generik komponen (${familyId.replace(/_/g, ' ')})`
        : 'Generik komponen sepeda motor',
      sourceNote:
        'Visualisasi konseptual bentuk komponen — bentuk fisik, soket, dan nomor part dapat berbeda antar tahun/varian.',
      licenseNote: 'Aset konseptual internal',
      isConceptual: true,
    };
  }

  return {
    src,
    tier: 'conceptual_ai',
    badgeLabel: 'Ilustrasi Konseptual · Posisi Umum',
    matchLabel: variantConfirmed
      ? 'Perkiraan posisi sistem pada keluarga model'
      : 'Ilustrasi umum — konfirmasi varian terlebih dahulu',
    sourceNote:
      'Ditampilkan karena diagram resmi pabrikan untuk varian spesifik belum tersedia pada basis data lokal.',
    licenseNote: 'Aset konseptual internal',
    isConceptual: true,
  };
}
