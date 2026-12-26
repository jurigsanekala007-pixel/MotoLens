import React, { useEffect, useRef, useState } from 'react';
import {
  EXPLODED_STAGES,
  FOUR_STROKE_STAGES,
  MOTORCYCLE_COMPONENTS,
  getComponentById,
} from '../data/motorData.ts';
import {
  EXPLODED_PART_CARDS,
  getStageVisual,
  getPartImage,
} from '../data/visualAssets.ts';
import {
  FlowLayer,
  HealthStatus,
  MotorCategory,
  VehicleFamilyId,
  VisualMode,
} from '../types/motolens.ts';
import { IsolatedSchematic } from './IsolatedSchematic.tsx';
import {
  Pause,
  Play,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  X,
  MessageSquare,
  Layers,
  Minimize2,
  Maximize2,
  Wrench,
  ShieldAlert,
} from 'lucide-react';

interface CameraState {
  x: number;
  y: number;
  zoom: number;
}

interface MotorcycleCanvasProps {
  motorCategory: MotorCategory;
  familyId?: VehicleFamilyId;
  variantConfirmed?: boolean;
  viewMode: VisualMode;
  onChangeViewMode: (mode: VisualMode) => void;
  faultSimulation: boolean;
  onToggleFault: (val: boolean) => void;
  componentStatuses: Record<string, HealthStatus>;
  selectedComponentId: string | null;
  onSelectComponent: (id: string) => void;
  cameraTarget: CameraState | null;
  onClearCameraTarget: () => void;
  focusReason: string | null;
  onAskAiAboutComponent: (id: string, prompt?: string) => void;
}

const FLOW_LEGEND: { id: FlowLayer; label: string; color: string }[] = [
  { id: 'air', label: 'Udara', color: '#38BDF8' },
  { id: 'fuel', label: 'Bensin / Api', color: '#F97316' },
  { id: 'coolant', label: 'Coolant', color: '#22C55E' },
  { id: 'electric', label: 'Arus ECU', color: '#EAB308' },
  { id: 'exhaust', label: 'Gas Buang', color: '#94A3B8' },
];

const STATUS_COLOR: Record<HealthStatus, string> = {
  CRITICAL: '#EF4444',
  WARNING: '#F59E0B',
  HEALTHY: '#10B981',
  NEUTRAL: '#38BDF8',
};

const STATUS_LABEL: Record<HealthStatus, string> = {
  CRITICAL: '✖ Kemungkinan Rusak',
  WARNING: '▲ Perlu Cek',
  HEALTHY: '● Normal',
  NEUTRAL: '○ Komponen',
};

const STATUS_GLYPH: Record<HealthStatus, string> = {
  CRITICAL: '!',
  WARNING: '?',
  HEALTHY: '✓',
  NEUTRAL: '·',
};

type CardTab = 'ringkasan' | 'gejala' | 'servis';

export function MotorcycleCanvas({
  motorCategory,
  familyId,
  variantConfirmed,
  viewMode,
  onChangeViewMode,
  faultSimulation,
  onToggleFault,
  componentStatuses,
  selectedComponentId,
  onSelectComponent,
  cameraTarget,
  onClearCameraTarget,
  focusReason,
  onAskAiAboutComponent,
}: MotorcycleCanvasProps) {
  const [camera, setCamera] = useState<CameraState>({ x: 500, y: 281, zoom: 1 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; cx: number; cy: number } | null>(null);
  const [activeFlows, setActiveFlows] = useState<Record<FlowLayer, boolean>>({
    air: true,
    fuel: true,
    coolant: true,
    electric: true,
    exhaust: true,
  });

  // Animation timeline state
  const [isPlaying, setIsPlaying] = useState(true);
  const [strokeStep, setStrokeStep] = useState(0);
  const [explodedStep, setExplodedStep] = useState(4);
  const [showHotspotCard, setShowHotspotCard] = useState(false);
  const [cardTab, setCardTab] = useState<CardTab>('ringkasan');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<HealthStatus | 'ALL'>('ALL');
  const [imgError, setImgError] = useState(false);

  const stageVisual = getStageVisual(motorCategory, viewMode);
  const coordMap = stageVisual.coords;

  // Reset camera cleanly when switching between X-Ray / Cutaway / Exploded or motor category
  const prevViewKeyRef = useRef<string>(`${motorCategory}-${viewMode}`);
  useEffect(() => {
    const key = `${motorCategory}-${viewMode}`;
    if (prevViewKeyRef.current !== key) {
      prevViewKeyRef.current = key;
      setImgError(false);
      setCamera({ x: 500, y: 281, zoom: 1 });
    }
  }, [motorCategory, viewMode]);

  // Sync AI or external camera focus requests onto exact calibrated asset coordinates
  useEffect(() => {
    if (cameraTarget) {
      const mapped = selectedComponentId ? coordMap[selectedComponentId] : undefined;
      if (cameraTarget.zoom <= 1.05) {
        setCamera({ x: 500, y: 281, zoom: 1 });
      } else if (mapped) {
        setCamera({ x: mapped.x, y: mapped.y, zoom: Math.min(2.6, mapped.zoom) });
      } else {
        setCamera(cameraTarget);
      }
      onClearCameraTarget();
    }
  }, [cameraTarget, coordMap, onClearCameraTarget, selectedComponentId]);

  // Auto-advance 4-stroke cycle when playing
  useEffect(() => {
    if (!isPlaying || viewMode === 'EXPLODED' || viewMode === 'ISOLATION') return;
    const intervalMs = faultSimulation ? 1450 : 950;
    const id = window.setInterval(() => {
      setStrokeStep((prev) => (prev + 1) % 4);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [isPlaying, faultSimulation, viewMode]);

  useEffect(() => {
    if (selectedComponentId && viewMode !== 'ISOLATION') {
      setShowHotspotCard(true);
    }
  }, [selectedComponentId, viewMode]);

  const visibleComponents = MOTORCYCLE_COMPONENTS.filter((c) =>
    c.applicableTo.includes(motorCategory)
  );
  const selectedComp = getComponentById(selectedComponentId);
  const explodeRatio = viewMode === 'EXPLODED' ? explodedStep / 4 : 0;
  const activeStroke = FOUR_STROKE_STAGES[strokeStep];

  const healthCounts = visibleComponents.reduce(
    (acc, comp) => {
      const st = componentStatuses[comp.id] ?? 'NEUTRAL';
      if (st === 'CRITICAL') acc.critical += 1;
      else if (st === 'WARNING') acc.warning += 1;
      else if (st === 'HEALTHY') acc.healthy += 1;
      return acc;
    },
    { critical: 0, warning: 0, healthy: 0 }
  );

  const focusPin = (compId: string) => {
    onSelectComponent(compId);
    setShowHotspotCard(true);
    if (viewMode !== 'EXPLODED') {
      const pt = coordMap[compId];
      if (pt) {
        setCamera({ x: pt.x, y: pt.y, zoom: Math.min(2.4, pt.zoom - 0.1) });
      }
    }
  };

  const handleCycleStatus = (status: 'CRITICAL' | 'WARNING' | 'HEALTHY') => {
    if (statusFilter === status) {
      setStatusFilter('ALL');
      return;
    }
    setStatusFilter(status);
    const matches = visibleComponents.filter(
      (c) => (componentStatuses[c.id] ?? 'NEUTRAL') === status
    );
    if (matches.length > 0) {
      const currentIdx = matches.findIndex((c) => c.id === selectedComponentId);
      const next = matches[(currentIdx + 1) % matches.length];
      setCardTab('ringkasan');
      focusPin(next.id);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, select, input')) return;
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      cx: camera.x,
      cy: camera.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = dragStartRef.current;
    if (!isDragging || !start) return;
    const dx = (e.clientX - start.x) / camera.zoom;
    const dy = (e.clientY - start.y) / camera.zoom;
    const nextX = Math.max(160, Math.min(840, start.cx - dx));
    const nextY = Math.max(90, Math.min(470, start.cy - dy));
    setCamera((prev) => ({
      ...prev,
      x: nextX,
      y: nextY,
    }));
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const handleZoom = (delta: number) => {
    setCamera((prev) => ({
      ...prev,
      zoom: Math.max(0.9, Math.min(3.0, Number((prev.zoom + delta).toFixed(2)))),
    }));
  };

  const handleResetView = () => {
    setStatusFilter('ALL');
    setCamera({ x: 500, y: 281, zoom: 1 });
  };

  const toggleFlow = (id: FlowLayer) => {
    setActiveFlows((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Compute SVG transform keeping (camera.x, camera.y) centered in 1000x562 viewBox
  const tx = 500 - camera.x * camera.zoom;
  const ty = 281 - camera.y * camera.zoom;

  const modes: { id: VisualMode; label: string }[] = [
    { id: 'X_RAY', label: 'X-Ray' },
    { id: 'CUTAWAY', label: 'Cutaway' },
    { id: 'EXPLODED', label: 'Exploded' },
    { id: 'ISOLATION', label: 'Isolasi' },
  ];

  const getPinOpacity = (compId: string) => {
    if (statusFilter === 'ALL') return 1;
    const st = componentStatuses[compId] ?? 'NEUTRAL';
    return st === statusFilter || compId === selectedComponentId ? 1 : 0.25;
  };

  const activeBaseImage = stageVisual.image;
  const visibleExplodedCards = EXPLODED_PART_CARDS.filter((card) =>
    visibleComponents.some((c) => c.id === card.id)
  );

  return (
    <div className="flex flex-col h-full bg-[#0F172A] relative overflow-hidden">
      {/* Canvas Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-2 bg-[#0F172A]/95 border-b border-[#334155]/80 shrink-0 z-20">
        <div className="flex items-center gap-2">
          <div
            role="tablist"
            aria-label="Mode visualisasi"
            className="flex items-center gap-1 p-1 bg-[#1E293B] rounded-md border border-[#334155]"
          >
            {modes.map((m) => {
              const active = viewMode === m.id;
              return (
                <button
                  key={m.id}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  onClick={() => {
                    onChangeViewMode(m.id);
                    if (m.id === 'ISOLATION' && !selectedComponentId) {
                      onSelectComponent('fuel_injector_assy');
                    }
                  }}
                  className={`px-2.5 sm:px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#38BDF8] text-[#0F172A] font-semibold'
                      : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>

          <select
            aria-label="Pilih komponen cepat"
            value={selectedComponentId ?? ''}
            onChange={(e) => {
              if (e.target.value) {
                focusPin(e.target.value);
              }
            }}
            className="hidden sm:block px-2 py-1.5 text-xs bg-[#1E293B] border border-[#334155] rounded-md text-[#CBD5E1] focus:outline-none focus:border-[#38BDF8] max-w-[165px] cursor-pointer"
          >
            <option value="">Loncat ke komponen...</option>
            {visibleComponents.map((comp) => (
              <option key={comp.id} value={comp.id}>
                {comp.shortName}
              </option>
            ))}
          </select>
        </div>

        {/* Condition Toggle */}
        <div className="flex items-center gap-1 p-1 bg-[#1E293B] rounded-md border border-[#334155]">
          <button
            type="button"
            onClick={() => onToggleFault(false)}
            className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              !faultSimulation
                ? 'bg-[#10B981]/20 text-[#34D399]'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            Normal
          </button>
          <button
            type="button"
            onClick={() => onToggleFault(true)}
            className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              faultSimulation
                ? 'bg-[#EF4444]/25 text-[#FCA5A5]'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            Simulasi Rusak
          </button>
        </div>
      </div>

      {/* Main Viewport Stage */}
      {viewMode === 'ISOLATION' && selectedComp ? (
        <div className="flex-1 min-h-0 overflow-hidden">
          <IsolatedSchematic
            component={selectedComp}
            motorCategory={motorCategory}
            familyId={familyId}
            variantConfirmed={variantConfirmed}
            status={componentStatuses[selectedComp.id] ?? 'NEUTRAL'}
            faultMode={faultSimulation}
            onExitIsolation={() => onChangeViewMode('CUTAWAY')}
            onAskAi={onAskAiAboutComponent}
          />
        </div>
      ) : (
        <div
          className={`flex-1 min-h-0 relative overflow-hidden select-none bg-[#0F172A] ${
            isDragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          onWheel={(e) => {
            if (e.deltaY < 0) handleZoom(0.18);
            else handleZoom(-0.18);
          }}
        >
          {/* Top-Left Status Filter Strip & AI Focus Banner */}
          <div className="absolute top-3 left-3 z-20 flex flex-col gap-2 max-w-[calc(100%-64px)]">
            <div className="inline-flex flex-wrap items-center gap-x-3 gap-y-1 px-2.5 py-1.5 bg-[#0F172A]/88 border border-[#334155] rounded-md text-[11px] font-mono backdrop-blur-sm">
              <button
                type="button"
                onClick={() => handleCycleStatus('CRITICAL')}
                className={`cursor-pointer transition-opacity whitespace-nowrap ${
                  statusFilter === 'ALL' || statusFilter === 'CRITICAL' ? 'opacity-100' : 'opacity-40'
                } text-[#FCA5A5] hover:underline`}
              >
                ✖ Rusak ({healthCounts.critical})
              </button>
              <span className="text-[#475569]" aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => handleCycleStatus('WARNING')}
                className={`cursor-pointer transition-opacity whitespace-nowrap ${
                  statusFilter === 'ALL' || statusFilter === 'WARNING' ? 'opacity-100' : 'opacity-40'
                } text-[#FCD34D] hover:underline`}
              >
                ▲ Perlu Cek ({healthCounts.warning})
              </button>
              <span className="text-[#475569]" aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => handleCycleStatus('HEALTHY')}
                className={`cursor-pointer transition-opacity whitespace-nowrap ${
                  statusFilter === 'ALL' || statusFilter === 'HEALTHY' ? 'opacity-100' : 'opacity-40'
                } text-[#6EE7B7] hover:underline`}
              >
                ● Normal ({healthCounts.healthy})
              </button>
              {statusFilter !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => setStatusFilter('ALL')}
                  className="text-[#38BDF8] hover:underline cursor-pointer ml-1"
                >
                  Semua
                </button>
              )}
            </div>

            <span
              title="Visualisasi ini adalah ilustrasi konseptual generatif untuk edukasi, bukan diagram resmi manual servis untuk varian motor tertentu."
              className="inline-flex w-fit px-2 py-0.5 bg-[#0F172A]/82 border border-[#334155]/90 rounded text-[10px] font-mono text-[#94A3B8] backdrop-blur-sm"
            >
              Ilustrasi Konseptual · bukan diagram resmi varian
            </span>

            {focusReason && (
              <div className="max-w-xs sm:max-w-sm px-3 py-1.5 bg-[#0F172A]/92 border border-[#38BDF8]/70 rounded-md text-xs text-[#F8FAFC] shadow-lg backdrop-blur-sm">
                <span className="text-[#38BDF8] font-medium">Fokus Kamera:</span>{' '}
                {focusReason}
              </div>
            )}
          </div>

          {/* Camera Zoom Controls */}
          <div className="absolute top-3 right-3 z-20 flex flex-col gap-1 bg-[#0F172A]/88 border border-[#334155] rounded-md p-1 backdrop-blur-sm">
            <button
              type="button"
              onClick={() => handleZoom(0.3)}
              title="Perbesar"
              className="p-1.5 text-[#CBD5E1] hover:text-[#38BDF8] hover:bg-[#1E293B] rounded cursor-pointer"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleZoom(-0.3)}
              title="Perkecil"
              className="p-1.5 text-[#CBD5E1] hover:text-[#38BDF8] hover:bg-[#1E293B] rounded cursor-pointer"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="text-[10px] font-mono text-[#94A3B8] text-center py-0.5 tabular-nums border-t border-[#334155]/70">
              {camera.zoom.toFixed(1)}×
            </span>
            <button
              type="button"
              onClick={handleResetView}
              title="Reset Kamera"
              className="p-1.5 text-[#CBD5E1] hover:text-[#38BDF8] hover:bg-[#1E293B] rounded cursor-pointer border-t border-[#334155]"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          {/* Photorealistic Hybrid Canvas SVG */}
          <svg
            viewBox="0 0 1000 562"
            className="w-full h-full block"
            aria-label="Visualisasi interaktif sistem mesin sepeda motor realistis"
          >
            <defs>
              <pattern id="workshopGrid" width="44" height="44" patternUnits="userSpaceOnUse">
                <path d="M 44 0 L 0 0 0 44" fill="none" stroke="#1E293B" strokeWidth="0.8" opacity="0.55" />
              </pattern>
              <filter id="glowRed" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <filter id="glowCyan" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="4" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <clipPath id="explodedClip">
                <rect x="0" y="0" width="190" height="128" rx="6" />
              </clipPath>
            </defs>

            <rect width="1000" height="562" fill="url(#workshopGrid)" />

            {/* Camera Transform Group */}
            <g
              style={{
                transform: `translate(${tx}px, ${ty}px) scale(${camera.zoom})`,
                transformOrigin: '0 0',
                transition: isDragging ? 'none' : 'transform 520ms cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            >
              {/* LAYER 1: Photorealistic Render Backdrop */}
              {!imgError && (
                <image
                  href={activeBaseImage}
                  x="0"
                  y="0"
                  width="1000"
                  height="562"
                  preserveAspectRatio="xMidYMid meet"
                  opacity={viewMode === 'EXPLODED' ? 0.34 : 1}
                  onError={() => setImgError(true)}
                  style={{ transition: 'opacity 320ms ease' }}
                />
              )}

              {/* LAYER 2: Animated System Flow Overlays Calibrated per Motor Category */}
              {viewMode === 'X_RAY' && motorCategory === 'matic_injeksi' && (
                <g pointerEvents="none">
                  {/* Air Intake Flow (Airbox -> Throttle Body -> Cylinder Head) */}
                  {activeFlows.air && (
                    <path
                      d="M732 338 L645 344 L595 318 L556 286"
                      fill="none"
                      stroke="#38BDF8"
                      strokeWidth="3"
                      strokeDasharray="7 5"
                      className={faultSimulation ? 'anim-flow-slow' : 'anim-flow-fast'}
                      opacity="0.92"
                    />
                  )}
                  {/* Fuel Line Flow (Fuel Pump -> Injector -> Intake) */}
                  {activeFlows.fuel && (
                    <path
                      d="M696 184 L640 232 L592 308 L556 290"
                      fill="none"
                      stroke="#F97316"
                      strokeWidth="3"
                      strokeDasharray="7 5"
                      className={faultSimulation ? 'anim-flow-slow' : 'anim-flow-fast'}
                      opacity="0.95"
                    />
                  )}
                  {/* Coolant Flow (Radiator -> Cylinder Water Jacket) */}
                  {activeFlows.coolant && (
                    <path
                      d="M294 252 L345 318 L480 318 L532 296"
                      fill="none"
                      stroke="#22C55E"
                      strokeWidth="2.5"
                      strokeDasharray="8 6"
                      className={faultSimulation ? 'anim-flow-slow' : 'anim-flow-med'}
                      opacity="0.88"
                    />
                  )}
                  {/* Electrical Signal Harness (ECU -> Coil -> Injector -> Fuel Pump) */}
                  {activeFlows.electric && (
                    <g>
                      <path
                        d="M416 388 L508 320 L586 250"
                        fill="none"
                        stroke="#EAB308"
                        strokeWidth="1.8"
                        strokeDasharray="4 5"
                        className="anim-flow-fast"
                      />
                      <path
                        d="M416 388 L592 312 L696 184"
                        fill="none"
                        stroke="#EAB308"
                        strokeWidth="1.5"
                        strokeDasharray="4 5"
                        className="anim-flow-med"
                      />
                    </g>
                  )}
                  {/* Exhaust Flow */}
                  {activeFlows.exhaust && (
                    <path
                      d="M524 316 L478 396 L640 432"
                      fill="none"
                      stroke="#94A3B8"
                      strokeWidth="2.5"
                      strokeDasharray="8 7"
                      className="anim-flow-med"
                      opacity="0.72"
                    />
                  )}
                  {/* Live Combustion Pulse inside Visible Cutaway Cylinder */}
                  {activeStroke.combustion > 0 && (
                    <circle
                      cx="546"
                      cy="280"
                      r={faultSimulation ? 9 : 14}
                      fill={faultSimulation ? '#F59E0B' : '#F97316'}
                      opacity={faultSimulation ? 0.36 : 0.62}
                      filter="url(#glowRed)"
                    />
                  )}
                  {activeStroke.sparkOn && (
                    <circle
                      cx="562"
                      cy="264"
                      r={faultSimulation ? 4 : 7}
                      fill={faultSimulation ? '#F59E0B' : '#7DD3FC'}
                      filter="url(#glowCyan)"
                    />
                  )}
                </g>
              )}

              {viewMode === 'X_RAY' && motorCategory === 'bebek_injeksi' && (
                <g pointerEvents="none">
                  {activeFlows.air && (
                    <path
                      d="M594 296 L536 300 L512 312 L436 350"
                      fill="none"
                      stroke="#38BDF8"
                      strokeWidth="2.8"
                      strokeDasharray="7 5"
                      className={faultSimulation ? 'anim-flow-slow' : 'anim-flow-fast'}
                    />
                  )}
                  {activeFlows.fuel && (
                    <path
                      d="M654 236 L584 268 L512 312 L436 350"
                      fill="none"
                      stroke="#F97316"
                      strokeWidth="2.8"
                      strokeDasharray="7 5"
                      className={faultSimulation ? 'anim-flow-slow' : 'anim-flow-fast'}
                    />
                  )}
                  {activeFlows.electric && (
                    <path
                      d="M348 276 L468 290 L422 322"
                      fill="none"
                      stroke="#EAB308"
                      strokeWidth="1.8"
                      strokeDasharray="4 5"
                      className="anim-flow-fast"
                    />
                  )}
                  {activeFlows.exhaust && (
                    <path
                      d="M446 376 L532 392 L670 398"
                      fill="none"
                      stroke="#94A3B8"
                      strokeWidth="2.4"
                      strokeDasharray="8 7"
                      className="anim-flow-med"
                    />
                  )}
                  {activeStroke.combustion > 0 && (
                    <circle
                      cx="434"
                      cy="354"
                      r={faultSimulation ? 8 : 13}
                      fill={faultSimulation ? '#F59E0B' : '#F97316'}
                      opacity={faultSimulation ? 0.36 : 0.62}
                      filter="url(#glowRed)"
                    />
                  )}
                  {activeStroke.sparkOn && (
                    <circle
                      cx="422"
                      cy="322"
                      r={faultSimulation ? 4 : 7}
                      fill={faultSimulation ? '#F59E0B' : '#7DD3FC'}
                      filter="url(#glowCyan)"
                    />
                  )}
                </g>
              )}

              {viewMode === 'X_RAY' && motorCategory === 'sport_injeksi' && (
                <g pointerEvents="none">
                  {activeFlows.air && (
                    <path
                      d="M436 278 L524 254 L546 272 L562 302"
                      fill="none"
                      stroke="#38BDF8"
                      strokeWidth="2.8"
                      strokeDasharray="7 5"
                      className={faultSimulation ? 'anim-flow-slow' : 'anim-flow-fast'}
                    />
                  )}
                  {activeFlows.fuel && (
                    <path
                      d="M508 184 L528 228 L546 272 L562 302"
                      fill="none"
                      stroke="#F97316"
                      strokeWidth="2.8"
                      strokeDasharray="7 5"
                      className={faultSimulation ? 'anim-flow-slow' : 'anim-flow-fast'}
                    />
                  )}
                  {activeFlows.coolant && (
                    <path
                      d="M646 268 L602 288 L562 318"
                      fill="none"
                      stroke="#22C55E"
                      strokeWidth="2.6"
                      strokeDasharray="7 5"
                      className={faultSimulation ? 'anim-flow-slow' : 'anim-flow-med'}
                    />
                  )}
                  {activeFlows.electric && (
                    <path
                      d="M284 248 L562 226 L588 244"
                      fill="none"
                      stroke="#EAB308"
                      strokeWidth="1.8"
                      strokeDasharray="4 5"
                      className="anim-flow-fast"
                    />
                  )}
                  {activeFlows.exhaust && (
                    <path
                      d="M598 334 L530 414 L340 426"
                      fill="none"
                      stroke="#94A3B8"
                      strokeWidth="2.5"
                      strokeDasharray="8 7"
                      className="anim-flow-med"
                    />
                  )}
                  {activeStroke.combustion > 0 && (
                    <circle
                      cx="566"
                      cy="296"
                      r={faultSimulation ? 8 : 13}
                      fill={faultSimulation ? '#F59E0B' : '#F97316'}
                      opacity={faultSimulation ? 0.36 : 0.62}
                      filter="url(#glowRed)"
                    />
                  )}
                  {activeStroke.sparkOn && (
                    <circle
                      cx="588"
                      cy="244"
                      r={faultSimulation ? 4 : 7}
                      fill={faultSimulation ? '#F59E0B' : '#7DD3FC'}
                      filter="url(#glowCyan)"
                    />
                  )}
                </g>
              )}

              {(viewMode === 'CUTAWAY' || viewMode === 'X_RAY') && motorCategory === 'karburator' && (
                <g pointerEvents="none">
                  {activeFlows.air && (
                    <path
                      d="M778 182 L724 172 L600 176 L516 176"
                      fill="none"
                      stroke="#38BDF8"
                      strokeWidth="3"
                      strokeDasharray="7 5"
                      className={faultSimulation ? 'anim-flow-slow' : 'anim-flow-fast'}
                    />
                  )}
                  {activeFlows.fuel && (
                    <path
                      d="M724 172 L620 184 L506 184"
                      fill="none"
                      stroke="#F97316"
                      strokeWidth="2.8"
                      strokeDasharray="6 4"
                      className={faultSimulation ? 'anim-flow-slow' : 'anim-flow-fast'}
                    />
                  )}
                  {activeFlows.electric && (
                    <path
                      d="M362 196 L464 116 L548 100 L494 104"
                      fill="none"
                      stroke="#EAB308"
                      strokeWidth="2"
                      strokeDasharray="4 4"
                      className="anim-flow-fast"
                    />
                  )}
                  {activeStroke.combustion > 0 && (
                    <circle
                      cx="494"
                      cy="188"
                      r={faultSimulation ? 10 : 18}
                      fill={faultSimulation ? '#F59E0B' : '#F97316'}
                      opacity={faultSimulation ? 0.36 : 0.64}
                      filter="url(#glowRed)"
                    />
                  )}
                  {activeStroke.sparkOn && (
                    <circle
                      cx="494"
                      cy="158"
                      r={faultSimulation ? 4 : 8}
                      fill={faultSimulation ? '#F59E0B' : '#38BDF8'}
                      filter="url(#glowCyan)"
                    />
                  )}
                </g>
              )}

              {viewMode === 'CUTAWAY' && motorCategory !== 'karburator' && (
                <g pointerEvents="none">
                  {/* Air Flow: Airbox -> Throttle Body -> Intake Port */}
                  {activeFlows.air && (
                    <path
                      d="M430 132 L548 128 L668 152 L732 204"
                      fill="none"
                      stroke="#38BDF8"
                      strokeWidth="3"
                      strokeDasharray="7 5"
                      className={faultSimulation ? 'anim-flow-slow' : 'anim-flow-fast'}
                    />
                  )}
                  {/* Fuel Spray Mist */}
                  {activeFlows.fuel && (
                    <path
                      d="M626 78 L646 132 L696 172"
                      fill="none"
                      stroke="#F97316"
                      strokeWidth="3"
                      strokeDasharray="6 4"
                      className={faultSimulation ? 'anim-flow-slow' : 'anim-flow-fast'}
                    />
                  )}
                  {/* Coolant jacket flow along cylinder wall */}
                  {activeFlows.coolant && (
                    <path
                      d="M640 286 L695 215 M776 266 L732 325"
                      fill="none"
                      stroke="#22C55E"
                      strokeWidth="2.8"
                      strokeDasharray="7 5"
                      className={faultSimulation ? 'anim-flow-slow' : 'anim-flow-med'}
                    />
                  )}
                  {/* Spark plug HT pulse */}
                  {activeFlows.electric && (
                    <path
                      d="M814 58 L782 126"
                      fill="none"
                      stroke="#EAB308"
                      strokeWidth="2.2"
                      strokeDasharray="4 4"
                      className="anim-flow-fast"
                    />
                  )}
                  {/* Exhaust flow down stainless header */}
                  {activeFlows.exhaust && (
                    <path
                      d="M812 276 L878 332 L788 432 L610 448 L420 444"
                      fill="none"
                      stroke="#94A3B8"
                      strokeWidth="3"
                      strokeDasharray="9 7"
                      className="anim-flow-med"
                    />
                  )}
                  {/* Live Combustion chamber flash on 4-stroke cycle */}
                  {activeStroke.combustion > 0 && (
                    <ellipse
                      cx="742"
                      cy="218"
                      rx="22"
                      ry="14"
                      transform="rotate(34 742 218)"
                      fill={faultSimulation ? '#F59E0B' : '#F97316'}
                      opacity={faultSimulation ? 0.35 : 0.65}
                      filter="url(#glowRed)"
                    />
                  )}
                  {activeStroke.sparkOn && (
                    <circle
                      cx="764"
                      cy="196"
                      r={faultSimulation ? 4 : 8}
                      fill={faultSimulation ? '#F59E0B' : '#38BDF8'}
                      filter="url(#glowCyan)"
                    />
                  )}
                  {/* CVT V-Belt Motion Overlay (only on CVT/Matik) */}
                  {motorCategory === 'matic_injeksi' && (
                    <path
                      d="M196 276 L448 278 A54 54 0 0 1 448 386 L196 382 A54 54 0 0 1 196 276 Z"
                      fill="none"
                      stroke={faultSimulation ? '#EF4444' : '#38BDF8'}
                      strokeWidth="2.4"
                      strokeDasharray="8 6"
                      opacity="0.7"
                      className={faultSimulation ? 'anim-belt-slip' : 'anim-belt'}
                    />
                  )}
                </g>
              )}

              {/* LAYER 3: Exploded Mode with Photorealistic Part Callout Cards */}
              {viewMode === 'EXPLODED' && (
                <g>
                  {visibleExplodedCards.map((card) => {
                    const basePt = coordMap[card.id] ?? { x: card.baseX, y: card.baseY };
                    const cx = basePt.x + (card.targetX - basePt.x) * explodeRatio;
                    const cy = basePt.y + (card.targetY - basePt.y) * explodeRatio;
                    const st = componentStatuses[card.id] ?? 'NEUTRAL';
                    const col = selectedComponentId === card.id ? '#38BDF8' : STATUS_COLOR[st];
                    const scale = 0.25 + 0.75 * explodeRatio;
                    const rw = card.w * scale;
                    const rh = card.h * scale;

                    return (
                      <g key={card.id}>
                        <line
                          x1={basePt.x}
                          y1={basePt.y}
                          x2={cx}
                          y2={cy}
                          stroke={col}
                          strokeWidth="1.5"
                          strokeDasharray="5 4"
                          opacity={0.3 + 0.6 * explodeRatio}
                        />
                        <circle cx={basePt.x} cy={basePt.y} r="4.5" fill={col} />
                        {explodeRatio > 0.15 && (
                          <g
                            transform={`translate(${cx - rw / 2}, ${cy - rh / 2})`}
                            style={{ transition: 'transform 380ms cubic-bezier(0.16, 1, 0.3, 1)' }}
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectComponent(card.id);
                              setShowHotspotCard(true);
                            }}
                            className="cursor-pointer"
                          >
                            <rect
                              width={rw}
                              height={rh}
                              rx="8"
                              fill="#0F172A"
                              stroke={col}
                              strokeWidth="2"
                            />
                            <image
                              href={card.image}
                              x="3"
                              y="3"
                              width={Math.max(1, rw - 6)}
                              height={Math.max(1, rh - 24)}
                              preserveAspectRatio="xMidYMid contain"
                            />
                            <text
                              x={rw / 2}
                              y={rh - 7}
                              textAnchor="middle"
                              fill="#F8FAFC"
                              fontSize={Math.max(8, 10 * scale)}
                              fontFamily="IBM Plex Mono"
                            >
                              {STATUS_GLYPH[st]} {card.label}
                            </text>
                          </g>
                        )}
                      </g>
                    );
                  })}
                </g>
              )}

              {/* LAYER 4: Interactive Hotspot Pins with Accessible Glyphs & Labels */}
              {visibleComponents.map((comp) => {
                const pt = coordMap[comp.id];
                if (!pt) return null;
                const status = componentStatuses[comp.id] ?? 'NEUTRAL';
                const isSelected = selectedComponentId === comp.id;
                const isHovered = hoveredId === comp.id;
                const pinColor = isSelected ? '#38BDF8' : STATUS_COLOR[status];
                const showLabel =
                  isSelected ||
                  isHovered ||
                  status === 'CRITICAL' ||
                  viewMode === 'EXPLODED';

                return (
                  <g
                    key={`pin-${comp.id}`}
                    transform={`translate(${pt.x}, ${pt.y})`}
                    opacity={getPinOpacity(comp.id)}
                    onMouseEnter={() => setHoveredId(comp.id)}
                    onMouseLeave={() => setHoveredId((prev) => (prev === comp.id ? null : prev))}
                    onClick={(e) => {
                      e.stopPropagation();
                      focusPin(comp.id);
                    }}
                    className="cursor-pointer"
                  >
                    {(status === 'CRITICAL' || isSelected) && (
                      <circle
                        r="16"
                        fill="none"
                        stroke={pinColor}
                        strokeWidth="1.6"
                        opacity="0.65"
                        className={status === 'CRITICAL' ? 'anim-fault-glow' : undefined}
                      />
                    )}
                    <circle
                      r="9.5"
                      fill="#0F172A"
                      fillOpacity="0.9"
                      stroke={pinColor}
                      strokeWidth="2.4"
                    />
                    <text
                      x="0"
                      y="3.5"
                      textAnchor="middle"
                      fill={pinColor}
                      fontSize="10"
                      fontWeight="700"
                      fontFamily="IBM Plex Mono"
                    >
                      {STATUS_GLYPH[status]}
                    </text>

                    {showLabel && (
                      <g transform="translate(0, -18)">
                        <rect
                          x={-(comp.shortName.length * 3.4 + (viewMode === 'EXPLODED' ? 14 : 8))}
                          y="-11"
                          width={comp.shortName.length * 6.8 + (viewMode === 'EXPLODED' ? 28 : 16)}
                          height="16"
                          rx="3"
                          fill="#0F172A"
                          fillOpacity="0.94"
                          stroke={pinColor}
                          strokeWidth="1"
                        />
                        <text
                          x="0"
                          y="0"
                          textAnchor="middle"
                          fill="#F8FAFC"
                          fontSize="8.8"
                          fontFamily="IBM Plex Mono"
                        >
                          {viewMode === 'EXPLODED'
                            ? `${comp.disassemblyOrder}. ${comp.shortName}`
                            : comp.shortName}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            </g>
          </svg>

          {/* Enhanced Tabbed Hotspot Inspector Card with Real Part Thumbnail */}
          {showHotspotCard && selectedComp && (
            <div className="absolute bottom-3 left-3 z-20 w-[calc(100%-24px)] sm:w-[400px] bg-[#1E293B]/97 border border-[#334155] rounded-lg p-3.5 shadow-2xl backdrop-blur-sm">
              <div className="flex items-start gap-3">
                <img
                  src={getPartImage(selectedComp.id, motorCategory)}
                  alt={selectedComp.name}
                  referrerPolicy="no-referrer"
                  className="w-16 h-14 object-cover rounded border border-[#334155] bg-[#0F172A] shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p
                    className="text-[11px] font-mono"
                    style={{
                      color: STATUS_COLOR[componentStatuses[selectedComp.id] ?? 'NEUTRAL'],
                    }}
                  >
                    {STATUS_LABEL[componentStatuses[selectedComp.id] ?? 'NEUTRAL']} ·{' '}
                    {selectedComp.systemLabel}
                  </p>
                  <h3 className="font-display text-sm font-bold text-[#F8FAFC] mt-0.5 truncate">
                    {selectedComp.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowHotspotCard(false)}
                  aria-label="Tutup kartu komponen"
                  className="p-1 text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-4 border-b border-[#334155] mt-2.5 text-[11px] font-medium">
                {(
                  [
                    { id: 'ringkasan', label: 'Ringkasan' },
                    { id: 'gejala', label: 'Gejala Rusak' },
                    { id: 'servis', label: 'Cek & Alat' },
                  ] as { id: CardTab; label: string }[]
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setCardTab(t.id)}
                    className={`relative pb-1.5 cursor-pointer transition-colors ${
                      cardTab === t.id
                        ? 'text-[#38BDF8]'
                        : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                    }`}
                  >
                    {t.label}
                    {cardTab === t.id && (
                      <span className="absolute left-0 right-0 bottom-0 h-0.5 bg-[#38BDF8]" />
                    )}
                  </button>
                ))}
              </div>

              <div className="mt-2.5 text-xs text-[#CBD5E1] leading-relaxed max-h-24 overflow-y-auto">
                {cardTab === 'ringkasan' && (
                  <div className="space-y-1.5">
                    <p>{selectedComp.functionText}</p>
                    <p className="text-[11px] font-mono text-[#94A3B8]">
                      Estimasi: <span className="text-[#F8FAFC]">{selectedComp.estimatedCostIdr}</span>
                    </p>
                  </div>
                )}
                {cardTab === 'gejala' && (
                  <ul className="space-y-1">
                    {selectedComp.symptoms.map((sym) => (
                      <li key={sym} className="flex items-start gap-1.5">
                        <span className="text-[#F59E0B]">·</span>
                        <span>{sym}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {cardTab === 'servis' && (
                  <div className="space-y-1.5">
                    <p>
                      <span className="text-[#94A3B8]">Standar:</span>{' '}
                      <span className="font-mono text-[#38BDF8]">{selectedComp.serviceLimit}</span>
                    </p>
                    <p>
                      <span className="text-[#94A3B8]">Torsi:</span>{' '}
                      <span className="font-mono text-[#F8FAFC]">{selectedComp.torqueSpec}</span>
                    </p>
                    <p className="inline-flex items-start gap-1.5 text-[11px]">
                      <Wrench className="w-3 h-3 text-[#94A3B8] shrink-0 mt-0.5" />
                      <span>{selectedComp.tools.join(' · ')}</span>
                    </p>
                    <p className="inline-flex items-start gap-1.5 text-[11px] text-[#FDE68A]">
                      <ShieldAlert className="w-3 h-3 text-[#F59E0B] shrink-0 mt-0.5" />
                      <span>{selectedComp.safetyNote}</span>
                    </p>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 mt-3">
                <button
                  type="button"
                  onClick={() =>
                    onAskAiAboutComponent(
                      selectedComp.id,
                      `Jelaskan penyebab umum kerusakan ${selectedComp.name}, cara mengeceknya, dan estimasi biayanya.`
                    )
                  }
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#38BDF8] text-[#0F172A] hover:bg-[#7DD3FC] rounded cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  Tanya AI Mekanik
                </button>
                <button
                  type="button"
                  onClick={() => onChangeViewMode('ISOLATION')}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#0F172A] border border-[#334155] text-[#F8FAFC] hover:border-[#38BDF8] rounded cursor-pointer"
                >
                  <Layers className="w-3.5 h-3.5" />
                  Detail Part
                </button>
              </div>
            </div>
          )}

          {/* Flow Legend Toggles (bottom right) */}
          {viewMode !== 'EXPLODED' && (
            <div className="hidden lg:flex items-center gap-1.5 absolute bottom-3 right-3 z-20 px-2.5 py-1.5 bg-[#0F172A]/88 border border-[#334155] rounded-md backdrop-blur-sm">
              {FLOW_LEGEND.map((flow) => {
                const on = activeFlows[flow.id];
                return (
                  <button
                    key={flow.id}
                    type="button"
                    onClick={() => toggleFlow(flow.id)}
                    className={`inline-flex items-center gap-1.5 px-1.5 py-0.5 text-[11px] rounded transition-opacity cursor-pointer ${
                      on ? 'opacity-100 text-[#F8FAFC]' : 'opacity-40 text-[#94A3B8]'
                    }`}
                  >
                    <span
                      className="w-2.5 h-0.5 inline-block rounded-full"
                      style={{ backgroundColor: flow.color }}
                    />
                    <span>{flow.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Bottom Timeline Scrubber */}
      {viewMode !== 'ISOLATION' && (
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 px-3 sm:px-4 py-2.5 bg-[#0F172A] border-t border-[#334155]/80 shrink-0 z-20">
          {viewMode === 'EXPLODED' ? (
            <>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setExplodedStep((s) => (s === 0 ? 4 : 0))}
                  title={explodedStep === 0 ? 'Urai semua' : 'Rakit kembali'}
                  className="p-1.5 rounded bg-[#1E293B] border border-[#334155] text-[#F8FAFC] hover:border-[#38BDF8] cursor-pointer"
                >
                  {explodedStep === 0 ? (
                    <Maximize2 className="w-3.5 h-3.5" />
                  ) : (
                    <Minimize2 className="w-3.5 h-3.5" />
                  )}
                </button>
                <span className="text-xs font-semibold text-[#38BDF8] whitespace-nowrap">
                  {EXPLODED_STAGES[explodedStep].label}
                </span>
              </div>
              <div className="flex-1 flex items-center gap-3 min-w-0">
                <input
                  type="range"
                  min={0}
                  max={4}
                  step={1}
                  value={explodedStep}
                  onChange={(e) => setExplodedStep(Number(e.target.value))}
                  aria-label="Tahapan urai komponen"
                  className="w-full accent-[#38BDF8] cursor-pointer"
                />
                <span className="text-xs font-mono text-[#94A3B8] tabular-nums shrink-0">
                  {explodedStep}/4
                </span>
              </div>
              <p className="hidden xl:block text-xs text-[#94A3B8] max-w-xs truncate">
                {EXPLODED_STAGES[explodedStep].desc}
              </p>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  aria-label={isPlaying ? 'Jeda animasi' : 'Putar animasi'}
                  className="p-1.5 rounded bg-[#1E293B] border border-[#334155] text-[#F8FAFC] hover:border-[#38BDF8] cursor-pointer"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                </button>
                <div className="leading-tight">
                  <p className="text-xs font-semibold text-[#F8FAFC] whitespace-nowrap">
                    {activeStroke.title}
                  </p>
                  <p className="text-[11px] font-mono text-[#94A3B8] tabular-nums">
                    Engkol {activeStroke.angle} · {faultSimulation ? 'Ritme Terganggu' : 'Siklus Normal'}
                  </p>
                </div>
              </div>
              <div className="flex-1 flex items-center gap-3 min-w-0">
                <input
                  type="range"
                  min={0}
                  max={3}
                  step={1}
                  value={strokeStep}
                  onChange={(e) => {
                    setIsPlaying(false);
                    setStrokeStep(Number(e.target.value));
                  }}
                  aria-label="Slider 4 langkah kerja mesin"
                  className="w-full accent-[#38BDF8] cursor-pointer"
                />
                <span className="text-xs font-mono text-[#94A3B8] tabular-nums shrink-0">
                  {strokeStep + 1}/4
                </span>
              </div>
              <p className="hidden xl:block text-xs text-[#94A3B8] max-w-sm truncate">
                {activeStroke.desc}
              </p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
