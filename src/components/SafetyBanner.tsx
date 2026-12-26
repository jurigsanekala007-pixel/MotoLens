import { AlertOctagon, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { RIDE_RECOMMENDATION_LABEL } from '../lib/safetyEngine.ts';
import type { SafetyAssessment } from '../types/motolens.ts';

interface SafetyBannerProps {
  safety: SafetyAssessment;
  compact?: boolean;
}

const STYLE_MAP = {
  CRITICAL: {
    wrap: 'bg-[#7F1D1D]/45 border-[#EF4444] text-[#FECACA]',
    title: 'text-[#FCA5A5]',
    icon: AlertOctagon,
    iconColor: 'text-[#EF4444]',
  },
  WARNING: {
    wrap: 'bg-[#78350F]/40 border-[#F59E0B] text-[#FDE68A]',
    title: 'text-[#FCD34D]',
    icon: AlertTriangle,
    iconColor: 'text-[#F59E0B]',
  },
  CAUTION: {
    wrap: 'bg-[#1E293B]/90 border-[#38BDF8]/60 text-[#E2E8F0]',
    title: 'text-[#7DD3FC]',
    icon: Info,
    iconColor: 'text-[#38BDF8]',
  },
  NORMAL: {
    wrap: 'bg-[#064E3B]/25 border-[#10B981]/50 text-[#D1FAE5]',
    title: 'text-[#6EE7B7]',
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
