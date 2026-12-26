import { AppSection, VisualMode } from '../types/motolens.ts';
import React, { ReactNode } from 'react';
import { Layers, Square, Loader2, X } from 'lucide-react';

interface TopBarProps {
  activeSection: AppSection;
  onNavigate: (section: AppSection) => void;
  onResetDiagnosis: () => void;
  viewMode: VisualMode;
  onViewModeChange: (mode: VisualMode) => void;
}

export function TopBar({
  activeSection,
  onNavigate,
  onResetDiagnosis,
  viewMode,
  onViewModeChange,
}: TopBarProps) {
  const navItems: { id: AppSection; label: string }[] = [
    { id: 'home', label: 'Beranda' },
    { id: 'workspace', label: 'Diagnosa & Visual' },
    { id: 'knowledge', label: 'Basis Data' },
    { id: 'compare', label: 'Bandingkan Kerja' },
    { id: 'mil', label: 'Kode MIL & OBD2' },
  ];

  // Mode label mapping
  const modeLabels: Record<VisualMode, string> = {
    X_RAY: 'X-Ray',
    CUTAWAY: 'Cutaway',
    EXPLODED: 'Exploded',
    ISOLATION: 'Isolation',
  };

  // Icon mapping for visual modes (motodiag pattern)
  const modeIcons = {
    X_RAY: <Loader2 className="w-4 h-4 shrink-0" />,
    CUTAWAY: <Layers className="w-4 h-4 shrink-0" />,
    EXPLODED: <Square className="w-4 h-4 shrink-0" />,
    ISOLATION: <X className="w-4 h-4 shrink-0" />,
  };

  // Active class for each mode button
  const getModeClasses = (mode: VisualMode) => {
    const base =
      'px-2.5 py-1.5 min-h-[34px] text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary-600)]';
    if (viewMode === mode) {
      return `${base} border-[var(--color-primary-600)]/60 bg-[var(--color-primary-100)] text-[var(--color-primary-600)]`;
    }
    return `${base} border-[var(--color-border)] bg-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text)]`;
  };

  return (
    <header className="flex items-center justify-between gap-4 px-4 sm:px-6 h-14 bg-[var(--color-canvas)] border-b border-[var(--color-border)]/80 shrink-0 z-30">
      {/* Zone 1: Single-line brand wordmark */}
      <button
        type="button"
        onClick={() => onNavigate('home')}
        className="font-display text-lg font-bold tracking-tight text-[var(--color-text)] whitespace-nowrap shrink-0 cursor-pointer hover:text-[var(--color-primary-600)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary-600)] rounded"
      >
        MotoLens AI
      </button>

      {/* Zone 2: Clean single-line navigation links */}
      <nav
        aria-label="Navigasi utama"
        className="hidden md:flex items-center gap-5 text-sm font-medium min-w-0 flex-1 justify-center"
      >
        {navItems.map((item) => {
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative py-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary-600)] rounded ${isActive ? 'text-[var(--color-primary-600)]' : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'}`}
            >
              {item.label}
              {isActive && (
                <span className="absolute left-0 right-0 -bottom-[17px] h-0.5 bg-[var(--color-primary-600)]" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Visual Mode Switch (workspace only) + Primary Action */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {activeSection === 'workspace' && (
          <div
            role="group"
            aria-label="Mode tampilan visual"
            className="hidden lg:flex items-center gap-1.5"
          >
            {(['X_RAY', 'CUTAWAY', 'EXPLODED', 'ISOLATION'] as VisualMode[]).map((modeKey) => (
              <button
                key={modeKey}
                type="button"
                aria-pressed={viewMode === modeKey}
                onClick={() => onViewModeChange(modeKey)}
                className={getModeClasses(modeKey)}
                aria-label={`Mode ${modeLabels[modeKey]}`}
              >
                {modeIcons[modeKey]}
                {modeLabels[modeKey]}
              </button>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={onResetDiagnosis}
          className="px-4 py-1.5 min-h-[34px] text-xs font-semibold text-[#0F172A] bg-[var(--color-primary-600)] hover:opacity-90 rounded-md transition-opacity whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary-600)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-canvas)]"
        >
          Diagnosa Baru
        </button>
      </div>
    </header>
  );
}