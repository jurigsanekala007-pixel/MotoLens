import { AppSection } from '../types/motolens.ts';

interface TopBarProps {
  activeSection: AppSection;
  onNavigate: (section: AppSection) => void;
  onResetDiagnosis: () => void;
}

export function TopBar({
  activeSection,
  onNavigate,
  onResetDiagnosis,
}: TopBarProps) {
  const navItems: { id: AppSection; label: string }[] = [
    { id: 'home', label: 'Beranda' },
    { id: 'workspace', label: 'Diagnosa & Visual' },
    { id: 'knowledge', label: 'Basis Data' },
    { id: 'compare', label: 'Bandingkan Kerja' },
    { id: 'mil', label: 'Kode MIL & OBD2' },
  ];

  return (
    <header className="flex items-center justify-between gap-8 px-4 sm:px-6 h-14 bg-[#0F172A] border-b border-[#334155]/80 shrink-0 z-30">
      {/* Zone 1: Single-line brand wordmark */}
      <button
        type="button"
        onClick={() => onNavigate('home')}
        className="font-display text-lg font-bold tracking-tight text-[#F8FAFC] whitespace-nowrap shrink-0 cursor-pointer hover:text-[#38BDF8] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] rounded"
      >
        MotoLens AI
      </button>

      {/* Zone 2: Clean single-line navigation links */}
      <nav
        aria-label="Navigasi utama"
        className="hidden md:flex items-center gap-6 text-sm font-medium"
      >
        {navItems.map((item) => {
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`relative py-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] rounded ${
                isActive
                  ? 'text-[#38BDF8]'
                  : 'text-[#94A3B8] hover:text-[#F8FAFC]'
              }`}
            >
              {item.label}
              {isActive && (
                <span className="absolute left-0 right-0 -bottom-[17px] h-0.5 bg-[#38BDF8]" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Single primary action */}
      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={onResetDiagnosis}
          className="px-4 py-1.5 text-xs font-semibold text-[#0F172A] bg-[#38BDF8] hover:bg-[#7DD3FC] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0F172A]"
        >
          Diagnosa Baru
        </button>
      </div>
    </header>
  );
}
