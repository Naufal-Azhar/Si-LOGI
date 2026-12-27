// Three.js interactive WebGL backdrop (Login Hero & Dashboard Hero)
// Graceful fallback bila offline / WebGL tidak tersedia.

const THREE_CDN = "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
let threePromise = null;
const activeCleanups = new Map();

function loadThree() {
  if (!threePromise) {
    threePromise = import(THREE_CDN).catch(() => null);
  }
  return threePromise;
}

export function disposeThreeScenes() {
  activeCleanups.forEach((fn) => {
    try { fn(); } catch { /* noop */ }
  });
  activeCleanups.clear();
}

export async function mountThreeScene(container, { variant = "login" } = {}) {
  if (!container) return;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

  // Bersihkan instance lama pada container yang sama
  if (activeCleanups.has(container)) {
    activeCleanups.get(container)();
    activeCleanups.delete(container);
  }

  const THREE = await loadThree();
  if (!THREE || !container.isConnected) return;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" });
  } catch {
    return;
  }

  const width = Math.max(container.clientWidth, 300);
  const height = Math.max(container.clientHeight, 160);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.domElement.className = "three-bg-canvas";
  container.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
  camera.position.z = variant === "login" ? 7.2 : 6.2;

  const group = new THREE.Group();
  scene.add(group);

  // Floating particles
  const count = variant === "login" ? 130 : 75;
  const positions = new Float32Array(count * 3);
  const spreadX = variant === "login" ? 10 : 13;
  const spreadY = variant === "login" ? 11 : 4.6;
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * spreadX;
    positions[i * 3 + 1] = (Math.random() - 0.5) * spreadY;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 4.5;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const pMat = new THREE.PointsMaterial({
    color: 0xffffff,
    size: variant === "login" ? 0.065 : 0.055,
    transparent: true,
    opacity: variant === "login" ? 0.72 : 0.55,
  });
  const points = new THREE.Points(pGeo, pMat);
  group.add(points);

  // Wireframe floating polyhedrons matching #0093ff + white accents
  const shapes = [];
  const shapeSpecs =
    variant === "login"
      ? [
          { geo: new THREE.IcosahedronGeometry(1.45, 1), pos: [1.6, 0.9, -0.6], color: 0x6ec5ff, opacity: 0.24 },
          { geo: new THREE.OctahedronGeometry(0.95, 0), pos: [-1.8, -1.7, -0.2], color: 0xffffff, opacity: 0.2 },
          { geo: new THREE.TorusGeometry(0.85, 0.06, 12, 48), pos: [-1.1, 2.2, -1.1], color: 0x0093ff, opacity: 0.38 },
        ]
      : [
          { geo: new THREE.IcosahedronGeometry(1.3, 1), pos: [4.2, 0.2, -0.8], color: 0x7ccbff, opacity: 0.25 },
          { geo: new THREE.TorusGeometry(0.75, 0.05, 10, 36), pos: [-4.4, -0.4, -1.0], color: 0xffffff, opacity: 0.18 },
        ];

  shapeSpecs.forEach((spec, idx) => {
    const mat = new THREE.MeshBasicMaterial({
      color: spec.color,
      wireframe: true,
      transparent: true,
      opacity: spec.opacity,
    });
    const mesh = new THREE.Mesh(spec.geo, mat);
    mesh.position.set(...spec.pos);
    group.add(mesh);
    shapes.push({ mesh, speed: 0.18 + idx * 0.08, baseY: spec.pos[1] });
  });

  // Mouse parallax
  let targetX = 0;
  let targetY = 0;
  const onPointerMove = (e) => {
    const rect = container.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    targetX = ((e.clientX - rect.left) / rect.width - 0.5) * 0.85;
    targetY = ((e.clientY - rect.top) / rect.height - 0.5) * 0.55;
  };
  window.addEventListener("pointermove", onPointerMove, { passive: true });

  // Responsive resize
  const resizeObserver = new ResizeObserver(() => {
    if (!container.isConnected) return;
    const w = Math.max(container.clientWidth, 1);
    const h = Math.max(container.clientHeight, 1);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });
  resizeObserver.observe(container);

  let rafId = 0;
  const clock = new THREE.Clock();

  const animate = () => {
    if (!container.isConnected) return;
    const t = clock.getElapsedTime();

    group.rotation.y += (targetX * 0.45 - group.rotation.y) * 0.05;
    group.rotation.x += (targetY * 0.35 - group.rotation.x) * 0.05;
    points.rotation.y = t * 0.04;

    shapes.forEach((s, i) => {
      s.mesh.rotation.x = t * s.speed * 0.6;
      s.mesh.rotation.y = t * s.speed;
      s.mesh.position.y = s.baseY + Math.sin(t * 0.9 + i) * 0.22;
    });

    renderer.render(scene, camera);
    rafId = requestAnimationFrame(animate);
  };
  rafId = requestAnimationFrame(animate);

  const cleanup = () => {
    cancelAnimationFrame(rafId);
    window.removeEventListener("pointermove", onPointerMove);
    resizeObserver.disconnect();
    pGeo.dispose();
    pMat.dispose();
    shapes.forEach((s) => {
      s.mesh.geometry.dispose();
      s.mesh.material.dispose();
    });
    renderer.dispose();
    renderer.domElement.remove();
  };

  activeCleanups.set(container, cleanup);
}
