import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CHANNEL_X, buildChannel, buildMembrane, buildPump, curve } from '../chapters/biology/action-potentials/parts';

/** The neuron lab's membrane, drawn small. Returns a switch that pauses it while off screen. */
export function mountHeroModel(canvas: HTMLCanvasElement): (visible: boolean) => void {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  const light = new THREE.DirectionalLight('#ffffff', 1.4);
  light.position.set(1.5, 2, 2.5);
  scene.add(light);

  const model = new THREE.Group();
  scene.add(model);
  const membrane = buildMembrane(0.085);
  const na = buildChannel('#f59e0b', true);
  const k = buildChannel('#6366f1', false);
  const pump = buildPump();
  ([[na, CHANNEL_X.na], [k, CHANNEL_X.k], [pump, CHANNEL_X.pump]] as const).forEach(([part, x]) => {
    part.group.position.set(x, curve(x, 0), 0);
    model.add(part.group);
  });
  model.add(membrane.group);

  const ion = new THREE.SphereGeometry(0.032, 16, 12);
  const stream = (color: string, x: number, from: number) => Array.from({ length: 5 }, (_, i) => {
    const mesh = new THREE.Mesh(ion, new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.35, roughness: 0.35 }));
    model.add(mesh);
    return { mesh, x, from, offset: i / 5 };
  });
  const ions = [...stream('#f0a81c', CHANNEL_X.na, 1), ...stream('#7c86ee', CHANNEL_X.k, -1)];

  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 20);
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return; // hidden: keep the last good size
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Far enough back to show the whole patch at any width.
    const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const distance = Math.max(0.52 / half, 1.45 / (half * camera.aspect));
    camera.position.set(0, distance * 0.24, distance);
    camera.lookAt(0, -0.02, 0);
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(canvas);
  resize();

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;
  const draw = (ms: number) => {
    const time = still.matches ? 1.6 : ms / 1000;
    membrane.jostle(time);
    pump.pose(time * 0.22);
    // Sodium opens first, then potassium, as in a spike.
    na.open(0.5 + 0.5 * Math.sin(time * 1.1));
    k.open(0.5 + 0.5 * Math.sin(time * 1.1 - 2));
    for (const { mesh, x, from, offset } of ions) {
      const u = (time * 0.32 + offset) % 1;
      mesh.position.set(x + Math.sin(u * 9) * 0.012, curve(x, 0) + from * (0.4 - u * 0.8), 0);
    }
    model.rotation.y = still.matches ? -0.12 : Math.sin(time * 0.25) * 0.22;
    renderer.render(scene, camera);
    frame = still.matches ? 0 : requestAnimationFrame(draw);
  };

  return (visible) => {
    cancelAnimationFrame(frame);
    frame = visible ? requestAnimationFrame(draw) : 0;
  };
}
