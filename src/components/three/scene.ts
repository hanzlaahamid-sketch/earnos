/**
 * The scroll-driven property tour: a lakeside village at dusk, a walk into one house, then its drawing.
 * Everything is built from code (no downloaded models), and a frame is drawn only when something changes.
 */
import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

/** Where the tour changes from the house to its drawing. */
export const DRAWING_FROM = 0.72;

type V3 = [number, number, number];
const SHOTS: [number, V3, V3][] = [
  [0.0, [6, 34, 92], [0, 2, -10]],
  [0.16, [30, 11, 52], [0, 4, -4]],
  [0.32, [3, 3.6, 25], [0, 3.6, 0]],
  [0.43, [0, 2.3, 9.5], [0, 2.5, -4]],
  [0.53, [0.6, 2.4, 1.6], [-4.5, 2.8, -6]],
  [0.63, [-1.6, 2.7, 0.4], [5.5, 2.4, -6]],
  [DRAWING_FROM, [-3.5, 3.4, 1.8], [6, 3, -7]],
];

function seeded(seed: number) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }

export function createTour(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  // sharp on high-resolution screens, without asking more than 4K of the graphics card
  const ratio = () => Math.min(window.devicePixelRatio || 1, 2, 3840 / Math.max(1, canvas.clientWidth));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x2b3550, 70, 260);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 900);
  const rand = seeded(7);

  /* ---------- sky and light ---------- */
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(420, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: "varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: `varying vec3 p;
      void main(){ float h = normalize(p).y;
        vec3 low = vec3(0.95,0.47,0.22), mid = vec3(0.20,0.27,0.45), high = vec3(0.025,0.05,0.13);
        vec3 c = h < 0.16 ? mix(low, mid, smoothstep(-0.02,0.16,h)) : mix(mid, high, smoothstep(0.16,0.7,h));
        gl_FragColor = vec4(c,1.0); }`,
  })));
  scene.add(new THREE.HemisphereLight(0x9db4e8, 0x2a1d14, 0.9));
  const sun = new THREE.DirectionalLight(0xffb070, 2.1);
  sun.position.set(-40, 26, 30);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 40, bottom: -20, near: 1, far: 140 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);

  /* ---------- materials ---------- */
  const std = (color: number, roughness = 0.85, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
  const wall = std(0xe9e4da), stone = std(0x8d857a, 0.95), roof = std(0x24262b, 0.6, { metalness: 0.3 }), timber = std(0x9a6a40, 0.65), timberDark = std(0x5b3b24, 0.6);
  const dark = std(0x17181c, 0.4, { metalness: 0.6 }), deck = std(0x6d4c33, 0.7), fabric = std(0xcfc8bb, 1), leaf = std(0x1d3d2c, 1), trunk = std(0x3a2a1e, 1);
  const lit = std(0xffd9a0, 0.3, { emissive: 0xffae55, emissiveIntensity: 1.35 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xaac4e8, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.16, depthWrite: false });

  const box = (parent: THREE.Object3D, size: V3, at: V3, material: THREE.Material, shadow = true) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
    mesh.position.set(...at);
    mesh.castShadow = mesh.receiveShadow = shadow;
    parent.add(mesh);
    return mesh;
  };
  const gable = (width: number, rise: number, depth: number) => {
    const s = new THREE.Shape();
    s.moveTo(-width / 2, 0); s.lineTo(width / 2, 0); s.lineTo(0, rise); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
    g.translate(0, 0, -depth / 2);
    return g;
  };

  /* ---------- village ---------- */
  const house = (w: number, h: number, d: number) => {
    const g = new THREE.Group();
    box(g, [w, h, d], [0, h / 2, 0], rand() > 0.35 ? wall : stone);
    const top = new THREE.Mesh(gable(w * 1.12, w * 0.42, d * 1.08), roof);
    top.position.y = h; top.castShadow = true; g.add(top);
    const columns = Math.max(2, Math.round(w / 1.9));
    for (let floor = 0; floor < Math.floor(h / 2.2); floor++) for (let i = 0; i < columns; i++) {
      if (rand() < 0.14) continue;
      const x = -w / 2 + (i + 0.5) * (w / columns);
      box(g, [w / columns * 0.62, 1.35, 0.08], [x, 1.15 + floor * 2.2, d / 2 + 0.03], lit, false);
      box(g, [0.06, 1.35, 0.1], [x, 1.15 + floor * 2.2, d / 2 + 0.05], dark, false);
    }
    box(g, [0.6, w * 0.4, 0.6], [w * 0.28, h + w * 0.24, -d * 0.2], stone);
    return g;
  };
  const spots: [number, number][] = [[-24, -4], [-37, 2], [-52, -6], [24, -5], [38, 1], [53, -7], [-18, -24], [-33, -28], [-47, -22], [-4, -30], [13, -27], [29, -24], [45, -30], [-62, -16], [63, -18]];
  for (const [x, z] of spots) {
    const h = house(6 + rand() * 4, rand() > 0.5 ? 4.6 : 3, 6 + rand() * 2);
    h.position.set(x + rand() * 2, 0, z);
    h.rotation.y = (rand() - 0.5) * 0.5 - x * 0.004;
    scene.add(h);
  }

  /* trees, drawn as one instanced mesh each */
  const crowns = new THREE.InstancedMesh(new THREE.ConeGeometry(1.2, 3.6, 9), leaf, 260);
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.2, 1.2, 6), trunk, 260);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let i = 0; i < 260; i++) {
    let x = 0, z = 0;
    do { x = (rand() - 0.5) * 170; z = -rand() * 75 + 6; } while (Math.abs(x) < 13 && z > -14);
    const k = 0.6 + rand() * 0.9;
    crowns.setMatrixAt(i, m.compose(new THREE.Vector3(x, 0.9 + 1.8 * k, z), q, new THREE.Vector3(k, k, k)));
    trunks.setMatrixAt(i, m.compose(new THREE.Vector3(x, 0.6, z), q, new THREE.Vector3(k, 1, k)));
  }
  crowns.castShadow = true;
  scene.add(crowns, trunks);

  /* mountains */
  for (let i = 0; i < 24; i++) {
    const h = 20 + rand() * 30, peak = new THREE.ConeGeometry(34 + rand() * 30, h, 18, 10);
    const at = peak.attributes.position;
    for (let v = 0; v < at.count; v++) if (at.getY(v) < h / 2 - 1) at.setXYZ(v, at.getX(v) + (rand() - 0.5) * 4, at.getY(v) + (rand() - 0.5) * 2.6, at.getZ(v) + (rand() - 0.5) * 4);
    peak.computeVertexNormals();
    const mesh = new THREE.Mesh(peak, new THREE.MeshStandardMaterial({ color: i % 3 ? 0x27324a : 0x33405c, roughness: 1, flatShading: true }));
    mesh.position.set(-200 + i * 17 + rand() * 10, h / 2 - 8, -125 - rand() * 55);
    scene.add(mesh);
  }

  /* land, shore and the lake that mirrors it all */
  box(scene, [260, 1, 110], [0, -0.55, -45], std(0x1b241f, 1));
  box(scene, [44, 0.3, 6.4], [0, -0.05, 7], deck);
  for (let i = -21; i <= 21; i += 3) box(scene, [0.16, 0.5, 0.16], [i, 0.3, 10], lit, false);
  const water = new Reflector(new THREE.PlaneGeometry(420, 200), { textureWidth: 1024, textureHeight: 1024, color: 0x5a6a86 });
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -0.25, 110);
  scene.add(water);

  /* ---------- the house we walk into ---------- */
  const home = new THREE.Group();
  scene.add(home);
  box(home, [17, 0.2, 13], [0, 0.02, -2.4], timber);
  for (let x = -8.2; x <= 8.2; x += 0.55) box(home, [0.02, 0.01, 13], [x, 0.13, -2.4], timberDark, false);
  box(home, [17, 7.4, 0.3], [0, 3.7, -8.8], wall);
  box(home, [0.3, 7.4, 13], [-8.5, 3.7, -2.4], wall);
  box(home, [0.3, 7.4, 13], [8.5, 3.7, -2.4], wall);
  box(home, [17.4, 0.3, 13.4], [0, 7.45, -2.4], wall);
  for (let x = -8; x <= 8; x += 0.75) box(home, [0.26, 0.2, 12.6], [x, 7.2, -2.4], timber, false);
  const lid = new THREE.Mesh(gable(18.6, 3.6, 14.2), roof);
  lid.position.set(0, 7.6, -2.4); lid.castShadow = true; home.add(lid);
  // glazed front with an open doorway
  box(home, [17.4, 0.7, 0.5], [0, 7.15, 4.1], dark);
  box(home, [17.2, 0.25, 0.3], [0, 4.6, 4.05], dark);
  for (const x of [-8.45, -6.4, -4.3, -2.2, 2.2, 4.3, 6.4, 8.45]) box(home, [0.16, 6.9, 0.3], [x, 3.55, 4.05], dark);
  for (const x of [-5.35, 5.35]) box(home, [6.2, 6.6, 0.05], [x, 3.5, 4.0], glass, false);
  box(home, [4.4, 2.1, 0.05], [0, 5.75, 4.0], glass, false);
  box(home, [5.4, 0.18, 2.4], [0, 4.6, 5.2], timberDark);
  // gallery floor, glass rail and stairs
  box(home, [8, 0.22, 4], [-4.4, 3.9, -6.7], timberDark);
  box(home, [8, 1.0, 0.04], [-4.4, 4.55, -4.72], glass, false);
  box(home, [8, 0.07, 0.1], [-4.4, 5.07, -4.72], dark, false);
  for (let i = 0; i < 16; i++) {
    box(home, [2.1, 0.12, 0.34], [6.9, 0.3 + i * 0.245, -1.9 - i * 0.34], timber);
    box(home, [2.1, 0.02, 0.04], [6.9, 0.22 + i * 0.245, -1.75 - i * 0.34], lit, false);
  }
  box(home, [8, 0.22, 2.2], [3.2, 3.9, -7.6], timberDark);
  // living room
  const soft = (size: V3, at: V3, material: THREE.Material) => {
    const mesh = new THREE.Mesh(new RoundedBoxGeometry(size[0], size[1], size[2], 3, 0.14), material);
    mesh.position.set(...at); mesh.castShadow = mesh.receiveShadow = true; home.add(mesh);
  };
  soft([4.2, 0.55, 1.5], [-4.6, 0.55, -4.4], fabric);
  soft([4.2, 0.9, 0.4], [-4.6, 1.15, -5.05], fabric);
  for (const x of [-6.55, -2.65]) soft([0.4, 0.75, 1.5], [x, 0.9, -4.4], fabric);
  soft([1.9, 0.16, 1.0], [-4.4, 0.55, -2.4], dark);
  soft([6.2, 0.05, 3.6], [-4.5, 0.15, -3.2], std(0x6f7480, 1));
  box(home, [4.6, 3.1, 0.35], [-4.4, 1.7, -8.5], stone);
  box(home, [2.2, 0.55, 0.06], [-4.4, 1.1, -8.3], lit, false);
  box(home, [2.6, 1.6, 0.08], [3.2, 2.5, -8.6], dark, false);
  box(home, [2.3, 1.3, 0.04], [3.2, 2.5, -8.54], std(0x31496b, 0.5, { emissive: 0x16263d }), false);
  for (const [x, y, z] of [[-4.4, 3.0, -3], [-2.4, 3.3, -3.6], [2.6, 4.9, -3], [3.8, 4.4, -4]] as V3[]) {
    box(home, [0.02, 7.3 - y, 0.02], [x, (7.3 + y) / 2, z], dark, false);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), lit); bulb.position.set(x, y, z); home.add(bulb);
  }
  for (const [x, y, z, power] of [[-4.2, 3.0, -3.2, 26], [3.2, 4.2, -3.2, 26], [-4.4, 1.2, -7.6, 10], [0, 5.8, 1.5, 18]] as [number, number, number, number][]) {
    const lamp = new THREE.PointLight(0xffb366, power, 16, 2); lamp.position.set(x, y, z); home.add(lamp);
  }
  // planting by the door
  for (const x of [-3.4, 3.4]) {
    box(home, [0.8, 0.8, 0.8], [x, 0.4, 5.2], dark);
    const shrub = new THREE.Mesh(new THREE.IcosahedronGeometry(0.65, 1), leaf); shrub.position.set(x, 1.25, 5.2); shrub.castShadow = true; home.add(shrub);
  }

  /* ---------- the drawing: the same house as ink lines ---------- */
  const paper = new THREE.Scene();
  paper.background = new THREE.Color(0xece6da);
  const ink = new THREE.LineBasicMaterial({ color: 0x1d2a38 }), faint = new THREE.LineBasicMaterial({ color: 0x9aa4ad, transparent: true, opacity: 0.55 });
  const drawing = new THREE.Group();
  paper.add(drawing);
  home.updateMatrixWorld(true);
  home.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const { width = 0, height = 0, depth = 0 } = (o.geometry as THREE.BoxGeometry).parameters ?? {};
    if (o.geometry.type === "BoxGeometry" && Math.max(width, height, depth) < 0.9) return;
    if (o.geometry.type === "BoxGeometry" && width < 0.05) return;
    const lines = new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry, 28), ink);
    lines.applyMatrix4(o.matrixWorld);
    drawing.add(lines);
  });
  const grid: number[] = [];
  for (let i = -30; i <= 30; i += 2) grid.push(i, 0, -30, i, 0, 26, -30, 0, i - 2, 30, 0, i - 2);
  paper.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(grid, 3)), faint));
  // dimension lines with end ticks
  const dims = [-8.5, 0, 7, 8.5, 0, 7, -8.5, -0.4, 7, -8.5, 0.4, 7, 8.5, -0.4, 7, 8.5, 0.4, 7, 10.4, 0, 4, 10.4, 7.6, 4, 10, 0, 4, 10.8, 0, 4, 10, 7.6, 4, 10.8, 7.6, 4];
  paper.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(dims, 3)), ink));

  /* ---------- drawing frames ---------- */
  const composer = new EffectComposer(renderer);
  const view = new RenderPass(scene, camera);
  composer.addPass(view);
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.42, 0.55, 0.82);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const from = new THREE.Vector3(), to = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  function place(p: number) {
    let i = 0;
    while (i < SHOTS.length - 2 && p > SHOTS[i + 1][0]) i++;
    const [p0, c0, t0] = SHOTS[i], [p1, c1, t1] = SHOTS[i + 1];
    const k = THREE.MathUtils.smoothstep(THREE.MathUtils.clamp((p - p0) / (p1 - p0), 0, 1), 0, 1);
    from.copy(a.set(...c0)).lerp(b.set(...c1), k);
    to.copy(a.set(...t0)).lerp(b.set(...t1), k);
  }

  let progress = 0, shadowsDrawn = false;
  function render() {
    if (progress < DRAWING_FROM) {
      place(progress);
      // a narrow screen needs to stand further back to see the same width
      const back = camera.aspect < 1 && progress < 0.4 ? 1 + (1 - camera.aspect) * 0.7 : 1;
      camera.fov = camera.aspect < 1 ? 58 : 42;
      camera.position.copy(from).sub(to).multiplyScalar(back).add(to);
      camera.lookAt(to);
      camera.updateProjectionMatrix();
      if (!shadowsDrawn) { renderer.shadowMap.needsUpdate = true; shadowsDrawn = true; }
      composer.render();
    } else {
      const k = THREE.MathUtils.clamp((progress - DRAWING_FROM) / (1 - DRAWING_FROM), 0, 1);
      const angle = -0.75 + k * 1.7, far = camera.aspect < 1 ? 52 : 33;
      camera.fov = 38;
      camera.position.set(Math.sin(angle) * far, 21 - k * 9, Math.cos(angle) * far);
      camera.lookAt(0, 3.2, -2);
      camera.updateProjectionMatrix();
      renderer.render(paper, camera);
    }
  }

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(ratio());
    renderer.setSize(w, h, false);
    composer.setPixelRatio(ratio());
    composer.setSize(w, h);
    camera.aspect = w / h;
    render();
  }

  resize();
  return {
    setProgress(p: number) { progress = p; render(); },
    resize,
    dispose() {
      for (const s of [scene, paper]) s.traverse((o) => {
        const mesh = o as THREE.Mesh;
        mesh.geometry?.dispose();
        for (const material of [mesh.material].flat()) material?.dispose();
      });
      water.dispose(); composer.dispose(); renderer.dispose();
    },
  };
}
