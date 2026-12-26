import { Gauge, Droplets, Bike } from 'lucide-react';
import type { MotorBrand, MotorCategory } from '../types/motolens.ts';

interface BikeProfileBarProps {
  motorBrand: MotorBrand;
  motorCategory: MotorCategory;
  selectedModelName: string;
  odometerKm: number;
  oilAgeKm: number;
}

const BRAND_LABEL: Record<MotorBrand, string> = {
  honda: 'Honda',
  yamaha: 'Yamaha',
  suzuki: 'Suzuki',
  kawasaki: 'Kawasaki',
  universal: 'Universal',
};

const CATEGORY_LABEL: Record<MotorCategory, string> = {
  matic_injeksi: 'Matic Injeksi',
  bebek_injeksi: 'Bebek Injeksi',
  sport_injeksi: 'Sport Injeksi',
  karburator: 'Karburator',
};

export function BikeProfileBar({
  motorBrand,
  motorCategory,
  selectedModelName,
  odometerKm,
  oilAgeKm,
}: BikeProfileBarProps) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2 bg-[var(--color-surface)] border-b border-[var(--color-border)] text-xs shrink-0">
      <div className="flex items-center gap-2 min-w-0">
        <Bike className="w-4 h-4 text-[var(--color-primary-600)] shrink-0" />
        <span className="font-semibold text-[var(--color-text)] truncate">
          {selectedModelName}
        </span>
        <span className="text-[var(--color-text-muted)] whitespace-nowrap">
          {BRAND_LABEL[motorBrand]} · {CATEGORY_LABEL[motorCategory]}
        </span>
      </div>
      <div className="flex items-center gap-3 text-[var(--color-text-muted)] font-mono">
        <span className="inline-flex items-center gap-1.5">
          <Gauge className="w-3.5 h-3.5" />
          {odometerKm.toLocaleString('id-ID')} km
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Droplets className="w-3.5 h-3.5" />
          Oli {oilAgeKm.toLocaleString('id-ID')} km
        </span>
      </div>
    </div>
  );
}
