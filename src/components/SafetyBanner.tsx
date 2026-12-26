import { AlertOctagon, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { RIDE_RECOMMENDATION_LABEL } from '../lib/safetyEngine.ts';
import type { SafetyAssessment } from '../types/motolens.ts';

interface SafetyBannerProps {
  safety: SafetyAssessment;
  compact?: boolean;
}

const STYLE_MAP = {
  CRITICAL: {
    wrap: 'bg-[var(--color-danger-100)] border-[#EF4444] text-[var(--color-danger-700)]',
    title: 'text-[var(--color-danger-700)]',
    icon: AlertOctagon,
    iconColor: 'text-[#EF4444]',
  },
  WARNING: {
    wrap: 'bg-[var(--color-warning-100)] border-[#F59E0B] text-[var(--color-warning-700)]',
    title: 'text-[var(--color-warning-700)]',
    icon: AlertTriangle,
    iconColor: 'text-[#F59E0B]',
  },
  CAUTION: {
    wrap: 'bg-[var(--color-surface)] border-[var(--color-primary-600)]/60 text-[var(--color-text)]',
    title: 'text-[var(--color-primary-600)]',
    icon: Info,
    iconColor: 'text-[var(--color-primary-600)]',
  },
  NORMAL: {
    wrap: 'bg-[var(--color-success-100)] border-[#10B981]/50 text-[var(--color-success-700)]',
    title: 'text-[var(--color-success-700)]',
    icon: CheckCircle2,
    iconColor: 'text-[#10B981]',
  },
} as const;

export function SafetyBanner({ safety, compact = false }: SafetyBannerProps) {
  const s = STYLE_MAP[safety.level];
  const Icon = s.icon;

  return (
    <div
      role={safety.level === 'CRITICAL' ? 'alert' : 'status'}
      className={`rounded-md border px-3 ${compact ? 'py-2 text-[11px]' : 'py-2.5 text-xs'} space-y-1.5 ${s.wrap}`}
    >
      <div className="flex items-start gap-2">
        <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${s.iconColor}`} />
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <span className={`font-semibold leading-snug ${s.title}`}>
              {safety.headline}
            </span>
            <span className="font-mono text-[10px] opacity-85">
              {safety.level}
            </span>
          </div>
          <p className="opacity-90 leading-snug">
            {RIDE_RECOMMENDATION_LABEL[safety.ride_recommendation]}
            {safety.level === 'NORMAL' && ' · Bukan sertifikasi keselamatan.'}
          </p>
        </div>
      </div>

      {!compact && safety.triggers.length > 0 && (
        <ul className="pl-6 space-y-0.5 list-disc opacity-90 text-[11px]">
          {safety.triggers.slice(0, 3).map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      )}

      {!compact && (safety.level === 'CRITICAL' || safety.level === 'WARNING') && safety.safe_actions.length > 0 && (
        <div className="pl-6 pt-1 border-t border-white/10 space-y-0.5 text-[11px]">
          <p className="font-semibold opacity-95">Langkah aman:</p>
          {safety.safe_actions.slice(0, 3).map((a) => (
            <p key={a} className="opacity-90 leading-snug">
              · {a}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
