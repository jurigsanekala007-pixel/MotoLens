import * as THREE from 'three';

// Inisialisasi renderer Three.js
export function initThreeCanvas(width: number, height: number): THREE.WebGLRenderer {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  return renderer;
}

// Buat scene Three.js dasar
export function createScene(): THREE.Scene {
  const scene = new THREE.Scene();
  // Warna latar belakang sesuai tema MotoLens
  scene.background = new THREE.Color(0x0f172a);
  return scene;
}

// Buat kameraPerspektif
export function createCamera(width: number, height: number, fov: number = 75): THREE.PerspectiveCamera {
  const aspect = width / height;
  const camera = new THREE.PerspectiveCamera(fov, aspect, 0.1, 100);
  camera.position.set(0, 0, 10);
  camera.lookAt(0, 0, 0);
  return camera;
}

// Tambahkan lighting dasar ke scene
export function addLights(scene: THREE.Scene) {
  // Cahaya ambiente (soft overall light)
  scene.add(new THREE.AmbientLight(0xffffff, 0.5));

  // Cahaya direktional (seperti matahari dari sisi)
  const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
  dirLight.position.set(5, 10, 7.5);
  dirLight.castShadow = true;
  scene.add(dirLight);

  // Cahaya fill (mencegah area terlalu gelap)
  const fillLight = new THREE.DirectionalLight(0xffffff, 0.3);
  fillLight.position.set(-5, -5, -5);
  scene.add(fillLight);
}

// Buat axis helper untuk debugging (tampilkan sumbu X, Y, Z)
export function addAxisHelpers(scene: THREE.Scene, size: number = 5) {
  scene.add(new THREE.AxesHelper(size));
}

// Buat sfer/bola sebagai placeholder komponen
export function createComponentSphere(
  radius: number = 1,
  widthSegments: number = 32,
  heightSegments: number = 32,
  color: number = 0x38BDF8
): THREE.Mesh {
  const geometry = new THREE.SphereGeometry(radius, widthSegments, heightSegments);
  const material = new THREE.MeshStandardMaterial({ color });
  return new THREE.Mesh(geometry, material);
}

// Buat kotak kubus sebagai placeholder komponen
export function createComponentBox(
  size: number = 2,
  color: number = 0x38BDF8
): THREE.Mesh {
  const geometry = new THREE.BoxGeometry(size, size, size);
  const material = new THREE.MeshStandardMaterial({ color });
  return new THREE.Mesh(geometry, material);
}

// Toggle enable/disable shadow pada mesh
export function setMeshShadow(mesh: THREE.Mesh, enable: boolean) {
  mesh.castShadow = enable;
  mesh.receiveShadow = enable;
}

// Export types untuk komponen 3D
export interface Component3DModel {
  id: string;
  name: string;
  threepackage: string;
  animations: string[];
  connections: string[];
  flowDirections: 'in' | 'out' | 'both';
  texture2d: string;
}