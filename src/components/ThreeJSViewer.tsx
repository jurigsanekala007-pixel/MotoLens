import * as THREE from 'three';
import { useEffect, useRef } from 'react';
import {
  addAxisHelpers,
  addLights,
  createCamera,
  createScene,
  initThreeCanvas,
  setMeshShadow,
} from '../lib/threeEngine';
import type { HealthStatus } from '../types/motolens.ts';

type ThreeJSViewerProps = {
  enabled: boolean;
  onToggle?: () => void;
  componentId?: string;
  label?: string;
  status?: HealthStatus;
  width?: number;
  height?: number;
};

const STATUS_COLOR: Record<HealthStatus, number> = {
  CRITICAL: 0xef4444,
  WARNING: 0xf59e0b,
  HEALTHY: 0x10b981,
  NEUTRAL: 0x38bdf8,
};

function buildConceptualAssembly(componentId: string | undefined, status: HealthStatus): THREE.Group {
  const group = new THREE.Group();
  const accentHex = STATUS_COLOR[status];
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.45, roughness: 0.5 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accentHex, metalness: 0.3, roughness: 0.4 });
  const id = (componentId ?? '').toLowerCase();

  if (id.includes('cvt') || id.includes('belt') || id.includes('pulley')) {
    const frontPulley = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.38, 28), accentMat);
    frontPulley.rotation.x = Math.PI / 2;
    frontPulley.position.set(-1.35, 0, 0);
    setMeshShadow(frontPulley, true);

    const rearPulley = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.45, 28), bodyMat);
    rearPulley.rotation.x = Math.PI / 2;
    rearPulley.position.set(1.35, 0, 0);
    setMeshShadow(rearPulley, true);

    const beltTop = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.12, 0.28), bodyMat);
    beltTop.position.set(0, 0.98, 0);
    const beltBottom = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.12, 0.28), bodyMat);
    beltBottom.position.set(0, -0.98, 0);

    group.add(frontPulley, rearPulley, beltTop, beltBottom);
  } else if (id.includes('spark') || id.includes('busi')) {
    const hexBody = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.65, 6), bodyMat);
    hexBody.position.y = 0.2;
    const insulator = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 1.2, 20), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35 }));
    insulator.position.y = 1.1;
    const thread = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.75, 20), accentMat);
    thread.position.y = -0.5;
    const terminal = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.35, 16), bodyMat);
    terminal.position.y = 1.85;
    group.add(hexBody, insulator, thread, terminal);
  } else if (id.includes('injector') || id.includes('fuel')) {
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.14, 0.8, 20), accentMat);
    nozzle.position.y = -0.95;
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.34, 1.4, 24), bodyMat);
    barrel.position.y = 0.1;
    const connector = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.45), accentMat);
    connector.position.set(0.48, 0.55, 0);
    const inlet = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.55, 20), bodyMat);
    inlet.position.y = 1.05;
    group.add(nozzle, barrel, connector, inlet);
  } else if (id.includes('battery') || id.includes('aki')) {
    const casing = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.5, 1.2), bodyMat);
    const topCap = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.22, 1.26), accentMat);
    topCap.position.y = 0.82;
    const posTerm = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.28, 16), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
    posTerm.position.set(-0.68, 1.05, 0);
    const negTerm = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.28, 16), new THREE.MeshStandardMaterial({ color: 0x94a3b8 }));
    negTerm.position.set(0.68, 1.05, 0);
    group.add(casing, topCap, posTerm, negTerm);
  } else {
    // Conceptual cylinder + piston silhouette
    const cylinder = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 1.7, 28, 1, true), new THREE.MeshStandardMaterial({ color: accentHex, transparent: true, opacity: 0.45, side: THREE.DoubleSide }));
    const head = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.35, 2.1), bodyMat);
    head.position.y = 1.02;
    const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.75, 24), bodyMat);
    piston.position.y = -0.15;
    setMeshShadow(head, true);
    setMeshShadow(piston, true);
    group.add(cylinder, head, piston);
  }

  return group;
}

function disposeGroup(group: THREE.Group) {
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      if (Array.isArray(obj.material)) {
        obj.material.forEach((m) => m.dispose());
      } else {
        obj.material.dispose();
      }
    }
  });
}

/**
 * ThreeJSViewer - Visualisasi 3D konseptual opsional (bukan model CAD resmi).
 * Mendukung drag-rotate interaktif dan cleanup WebGL penuh saat unmount/nonaktif.
 */
export function ThreeJSViewer({
  enabled,
  onToggle,
  componentId,
  label,
  status = 'NEUTRAL',
  width = 400,
  height = 300,
}: ThreeJSViewerProps) {
  const canvasHostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = canvasHostRef.current;
    if (!enabled || !host) return;

    const initialW = Math.max(host.clientWidth || width, 200);
    const initialH = Math.max(host.clientHeight || height, 200);

    const renderer = initThreeCanvas(initialW, initialH);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    host.appendChild(renderer.domElement);

    const scene = createScene();
    addLights(scene);
    addAxisHelpers(scene, 2.5);

    const assembly = buildConceptualAssembly(componentId, status);
    scene.add(assembly);

    const camera = createCamera(initialW, initialH);
    camera.position.set(0, 1.4, 5.2);
    camera.lookAt(0, 0, 0);

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      assembly.rotation.y += (e.clientX - lastX) * 0.01;
      assembly.rotation.x = Math.max(-1.1, Math.min(1.1, assembly.rotation.x + (e.clientY - lastY) * 0.01));
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onPointerUp = () => {
      dragging = false;
    };

    const dom = renderer.domElement;
    dom.style.cursor = 'grab';
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const handleResize = () => {
      if (!host) return;
      const w = Math.max(host.clientWidth || width, 200);
      const h = Math.max(host.clientHeight || height, 200);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    window.addEventListener('resize', handleResize);

    let rafId = 0;
    const animate = () => {
      if (!dragging && !reducedMotion) {
        assembly.rotation.y += 0.005;
      }
      renderer.render(scene, camera);
      rafId = window.requestAnimationFrame(animate);
    };
    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      disposeGroup(assembly);
      renderer.dispose();
      if (dom.parentElement === host) {
        host.removeChild(dom);
      }
    };
  }, [enabled, componentId, status, width, height]);

  return (
    <div
      className="border border-[var(--color-border)] rounded-lg bg-[var(--color-surface)]/80 p-3 sm:p-4"
      role="region"
      aria-label="Three.js 3D Viewer - Visualisasi konseptual komponen motor"
    >
      {enabled ? (
        <div className="relative h-[300px] sm:h-[360px] w-full rounded-lg overflow-hidden border border-[var(--color-border)] bg-[var(--color-canvas)]">
          <div ref={canvasHostRef} className="w-full h-full" />

          <div className="pointer-events-none absolute top-2 left-2 right-2 flex flex-wrap items-center justify-between gap-2">
            <span className="px-2 py-0.5 rounded bg-[var(--color-canvas)]/90 border border-[var(--color-border)] text-[10px] font-mono text-[var(--color-text-muted)]">
              ILUSTRASI 3D KONSEPTUAL — BUKAN MODEL CAD RESMI
            </span>
            {onToggle && (
              <button
                type="button"
                onClick={onToggle}
                className="pointer-events-auto px-2.5 py-1 rounded bg-[var(--color-primary-100)] border border-[var(--color-primary-600)]/50 text-[var(--color-primary-600)] hover:opacity-90 text-[11px] font-medium cursor-pointer"
                aria-label="Kembali ke tampilan 2D"
              >
                Tutup 3D
              </button>
            )}
          </div>

          <div className="pointer-events-none absolute bottom-2 left-2 right-2 flex items-center justify-between text-[10px] text-[var(--color-text-muted)] font-mono">
            <span>{label ? `Komponen: ${label}` : 'Siluet konseptual'}</span>
            <span>Seret untuk memutar</span>
          </div>
        </div>
      ) : (
        <div className="p-4 text-center text-[var(--color-text-muted)]">
          <p className="text-sm">Tampilan 3D Non-aktif</p>
          {onToggle && (
            <button
              type="button"
              onClick={onToggle}
              className="mt-2 inline-flex items-center gap-2 px-3 py-1.5 min-h-[36px] rounded bg-[var(--color-primary-100)] border border-[var(--color-primary-600)]/40 text-[var(--color-primary-600)] hover:opacity-90 text-xs font-medium cursor-pointer"
            >
              Aktifkan Visual 3D
            </button>
          )}
        </div>
      )}
    </div>
  );
}
