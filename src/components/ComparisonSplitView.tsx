import { useState, useEffect } from 'react';
import { FOUR_STROKE_STAGES } from '../data/motorData.ts';
import { VISUAL_ASSETS } from '../data/visualAssets.ts';
import { Pause, Play } from 'lucide-react';

type CompareSystem = 'injector' | 'spark' | 'cvt' | 'combustion';

export function ComparisonSplitView() {
  const [system, setSystem] = useState<CompareSystem>('injector');
  const [isPlaying, setIsPlaying] = useState(true);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => setStep((s) => (s + 1) % 4), 1000);
    return () => window.clearInterval(id);
  }, [isPlaying]);

  const systems: {
    id: CompareSystem;
    label: string;
    image: string;
    normalDesc: string;
    faultDesc: string;
    symptom: string;
    normalLabel: string;
    faultLabel: string;
  }[] = [
    {
      id: 'injector',
      label: 'Injektor BBM',
      image: VISUAL_ASSETS.partInjector,
      normalLabel: '294 kPa · Kabut Halus & Simetris',
      faultLabel: '185 kPa · Mampet / Menetes',
      normalDesc:
        'Tekanan stabil, semprotan kabut halus dan merata sehingga campuran udara-bensin terbakar sempurna.',
      faultDesc:
        'Ujung nozzle berkerak atau O-ring aus membuat bensin menetes kasar sehingga mesin tersendat dan boros.',
      symptom: 'Brebet di putaran atas, susah hidup pagi, ujung busi hitam kering.',
    },
    {
      id: 'spark',
      label: 'Busi & Koil HT',
      image: VISUAL_ASSETS.partSparkPlug,
      normalLabel: 'Api Biru Tajam · Celah 0,85 mm',
      faultLabel: 'Api Kuning Lemah · Kerak Karbon',
      normalDesc:
        'Koil menyalurkan tegangan ±20.000V stabil menghasilkan percikan api biru fokus di antara elektroda.',
      faultDesc:
        'Elektroda aus atau tertutup jelaga karbon menghambat loncatan api sehingga pembakaran sering gagal.',
      symptom: 'Starter panjang, mesin mati saat hujan atau suhu panas.',
    },
    {
      id: 'cvt',
      label: 'Pulley & V-Belt CVT',
      image: VISUAL_ASSETS.partCvt,
      normalLabel: 'Belt Mencengkeram Rata · Putaran Halus',
      faultLabel: 'Debu Kampas · Belt Selip / Gredek',
      normalDesc:
        'Roller bulat mulus bergerak simetris di jalur variator, V-belt kencang, dan kampas ganda bersih.',
      faultDesc:
        'Penumpukan debu kampas ganda dan roller peang menimbulkan getaran dan hentakan saat angkatan awal.',
      symptom: 'Gredek saat kecepatan 0–20 km/jam, tarikan berat & top speed turun.',
    },
    {
      id: 'combustion',
      label: 'Ruang Bakar 4-Tak',
      image: VISUAL_ASSETS.motoCutaway,
      normalLabel: 'Kompresi Rapat · Klep Sinkron',
      faultLabel: 'Kompresi Bocor · Tenaga Drop',
      normalDesc:
        'Cincin piston dan payung klep menutup rapat saat langkah kompresi sehingga ledakan pembakaran maksimal.',
      faultDesc:
        'Kerak ruang bakar atau klep bocor mengurangi tekanan kompresi, menaikkan suhu mesin dan asap buang.',
      symptom: 'Ngempos di tanjakan, bunyi ngelitik, mesin cepat overheat.',
    },
  ];

  const active = systems.find((s) => s.id === system)!;
  const stroke = FOUR_STROKE_STAGES[step];

  const renderVisualCard = (fault: boolean) => (
    <div className="relative rounded-md overflow-hidden bg-[#0F172A] border border-[#334155]">
      <img
        src={active.image}
        alt={`${active.label} - ${fault ? 'Simulasi Rusak' : 'Kondisi Normal'}`}
        referrerPolicy="no-referrer"
        className="w-full h-56 sm:h-64 object-contain bg-[#0F172A] block"
        style={{
          filter: fault
            ? 'sepia(0.28) hue-rotate(-25deg) contrast(1.08) brightness(0.9)'
            : 'contrast(1.04) saturate(1.05)',
        }}
      />

      {/* Animated semantic overlay illustrating Normal vs Fault behavior directly on real hardware */}
      <svg viewBox="0 0 360 220" className="absolute inset-0 w-full h-full pointer-events-none">
        {system === 'injector' && !fault && (
          <g className="anim-flow-fast">
            <path
              d="M90 170 L32 212 M90 170 L56 216 M90 170 L82 218 M90 170 L108 216"
              stroke="#38BDF8"
              strokeWidth="2.5"
              strokeDasharray="5 4"
              opacity="0.9"
            />
          </g>
        )}
        {system === 'injector' && fault && (
          <g>
            <circle cx="88" cy="176" r="14" fill="none" stroke="#EF4444" strokeWidth="2" className="anim-fault-glow" />
            <path
              d="M84 184 L82 216 M92 184 L95 210"
              stroke="#EF4444"
              strokeWidth="4"
              strokeDasharray="6 8"
              className="anim-flow-slow"
            />
          </g>
        )}

        {system === 'spark' && !fault && (
          <g className="anim-spark">
            <circle cx="172" cy="166" r="16" fill="#38BDF8" fillOpacity="0.35" />
            <path d="M166 164 L174 168 L170 172 L178 168" stroke="#7DD3FC" strokeWidth="2.8" fill="none" />
          </g>
        )}
        {system === 'spark' && fault && (
          <g>
            <circle cx="172" cy="166" r="16" fill="#EF4444" fillOpacity="0.22" className="anim-fault-glow" />
            <circle cx="172" cy="166" r="5" fill="#F59E0B" />
          </g>
        )}

        {system === 'cvt' && (
          <path
            d="M112 72 L245 58 A55 55 0 0 1 245 162 L112 146 A38 38 0 0 1 112 72 Z"
            fill="none"
            stroke={fault ? '#EF4444' : '#38BDF8'}
            strokeWidth="3"
            strokeDasharray="8 6"
            className={fault ? 'anim-belt-slip' : 'anim-belt'}
            opacity="0.82"
          />
        )}

        {system === 'combustion' && (
          <g>
            <circle
              cx="256"
              cy="92"
              r={stroke.combustion > 0 ? 22 : 11}
              fill={fault ? '#EF4444' : '#F97316'}
              opacity={stroke.combustion > 0 ? 0.45 : 0.14}
              style={{ transition: 'all 260ms ease' }}
            />
          </g>
        )}
      </svg>

      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0F172A]/95 via-[#0F172A]/60 to-transparent px-3 py-2 flex items-center justify-between text-[11px] font-mono">
        <span className={fault ? 'text-[#FCA5A5]' : 'text-[#6EE7B7]'}>
          {fault ? active.faultLabel : active.normalLabel}
        </span>
      </div>
    </div>
  );

  return (
    <div className="h-full overflow-y-auto px-4 sm:px-6 py-6 bg-[#0F172A]">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#F8FAFC] tracking-tight">
              Perbandingan Kondisi Normal vs. Rusak
            </h1>
            <p className="text-sm text-[#94A3B8] mt-1">
              Visual potongan melintang asli dengan overlay simulasi aliran dan pengapian untuk membandingkan kondisi sehat vs gangguan.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#1E293B] border border-[#334155] rounded-md self-start">
            {systems.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSystem(s.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  system === s.id
                    ? 'bg-[#38BDF8] text-[#0F172A] font-semibold'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* Split-View Side-by-Side */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
          <div className="flex flex-col rounded-lg bg-[#1E293B]/60 border border-[#10B981]/50 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#F8FAFC]">
                Kondisi Normal
              </h2>
              <span className="text-xs font-mono text-[#34D399]">● Sehat</span>
            </div>
            {renderVisualCard(false)}
            <p className="text-sm text-[#CBD5E1] leading-relaxed">{active.normalDesc}</p>
          </div>

          <div className="flex flex-col rounded-lg bg-[#1E293B]/60 border border-[#EF4444]/50 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-[#F8FAFC]">
                Simulasi Rusak
              </h2>
              <span className="text-xs font-mono text-[#FCA5A5]">✖ Gangguan</span>
            </div>
            {renderVisualCard(true)}
            <p className="text-sm text-[#CBD5E1] leading-relaxed">{active.faultDesc}</p>
          </div>
        </div>

        {system === 'combustion' && (
          <div className="flex items-center gap-4 p-4 rounded-lg bg-[#1E293B]/60 border border-[#334155]">
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              className="p-2 rounded bg-[#0F172A] border border-[#334155] text-[#F8FAFC] hover:border-[#38BDF8] cursor-pointer"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>
            <div className="flex-1 space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#F8FAFC]">{stroke.title}</span>
                <span className="font-mono text-[#94A3B8] tabular-nums">{stroke.angle}</span>
              </div>
              <input
                type="range"
                min={0}
                max={3}
                step={1}
                value={step}
                onChange={(e) => {
                  setIsPlaying(false);
                  setStep(Number(e.target.value));
                }}
                className="w-full accent-[#38BDF8] cursor-pointer"
              />
            </div>
          </div>
        )}

        <div className="px-4 py-3 rounded-lg bg-[#1E293B]/40 border border-[#334155] text-sm text-[#CBD5E1]">
          <span className="font-semibold text-[#F59E0B]">Gejala di jalan:</span> {active.symptom}
        </div>
      </div>
    </div>
  );
}
