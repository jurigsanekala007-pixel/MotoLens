import type { FlowLayer, HealthStatus } from '../../types/motolens.ts';

interface CanvasFlowOverlayProps {
  activeFlows: Record<FlowLayer, boolean>;
  visibleComponentIds: Set<string>;
  componentStatuses: Record<string, HealthStatus>;
  faultSimulation: boolean;
  isPlaying: boolean;
}

/**
 * Renders animated schematic flow lines for hybrid model-specific subsystems
 * (Brake hydraulics, ABS wheel sensor signal, Smart Key SCU, and VVA actuator).
 */
export function CanvasFlowOverlay({
  activeFlows,
  visibleComponentIds,
  componentStatuses,
  faultSimulation,
  isPlaying,
}: CanvasFlowOverlayProps) {
  const animClass = isPlaying ? 'anim-flow-fast' : '';
  const hasBrake = visibleComponentIds.has('brake_system');
  const hasAbs = visibleComponentIds.has('abs_system');
  const hasSmartKey = visibleComponentIds.has('smart_key_immobilizer');
  const hasVva = visibleComponentIds.has('vva_actuator');

  const isFaulted = (id: string) =>
    faultSimulation &&
    (componentStatuses[id] === 'CRITICAL' || componentStatuses[id] === 'WARNING');

  return (
    <g pointerEvents="none">
      {/* Brake hydraulic line (Master/Handlebar -> Front Caliper) */}
      {hasBrake && activeFlows.electric && (
        <path
          d="M 330 175 Q 275 260 225 405"
          fill="none"
          stroke={isFaulted('brake_system') ? '#EF4444' : '#38BDF8'}
          strokeWidth="2"
          strokeDasharray="6 4"
          opacity={0.75}
          className={animClass}
        />
      )}

      {/* ABS Wheel Speed Sensor -> ECU/Modulator */}
      {hasAbs && activeFlows.electric && (
        <path
          d="M 255 375 Q 345 335 430 270"
          fill="none"
          stroke={isFaulted('abs_system') ? '#EF4444' : '#EAB308'}
          strokeWidth="2"
          strokeDasharray="4 4"
          opacity={0.8}
          className={animClass}
        />
      )}

      {/* Smart Key SCU -> ECU Immobilizer Auth */}
      {hasSmartKey && activeFlows.electric && (
        <path
          d="M 350 195 Q 395 230 435 270"
          fill="none"
          stroke={isFaulted('smart_key_immobilizer') ? '#EF4444' : '#A78BFA'}
          strokeWidth="2"
          strokeDasharray="3 5"
          opacity={0.85}
          className={animClass}
        />
      )}

      {/* VVA Actuator -> Intake/Cylinder Head */}
      {hasVva && activeFlows.air && (
        <path
          d="M 515 295 Q 535 320 555 335"
          fill="none"
          stroke={isFaulted('vva_actuator') ? '#EF4444' : '#34D399'}
          strokeWidth="2.5"
          strokeDasharray="5 3"
          opacity={0.85}
          className={animClass}
        />
      )}
    </g>
  );
}
