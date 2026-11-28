import * as THREE from "three";
import { MarchingCubes } from "three/examples/jsm/objects/MarchingCubes.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export type FractureView = {
  draw: (progress: number) => void;
  destroy: () => void;
};
const clamp = (v: number) => Math.max(0, Math.min(1, v));
function smooth(a: number, b: number, t: number) {
  const x = clamp((t - a) / (b - a));
  return x * x * (3 - 2 * x);
}
const TAU = Math.PI * 2;
function grain(x: number, y: number, z: number) {
  return (
    Math.sin(8.1 * x + 2.7 * z) * Math.cos(7.3 * y - 2 * x) +
    0.36 * Math.sin(16 * z + 4 * y) * Math.sin(15 * x - 3 * y)
  );
}

// Three petals with matching jagged edges, sculpted independently so their tips
// can peel away while their bases remain fastened to the starch.
function hull(petal: number) {
  const positions: number[] = [],
    colors: number[] = [],
    faces: number[] = [];
  const slices = 33,
    bands = 39;
  const boundary = (j: number, t: number) =>
    (j * TAU) / 3 +
    0.11 * Math.sin(t * 8 + (j * TAU) / 3) +
    0.045 * Math.sin(t * 37 + (j * TAU) / 3);
  for (let row = 0; row <= bands; row++) {
    const t = row / bands;
    const radius =
      Math.pow(Math.max(0.0001, Math.sin(t * Math.PI)), 0.73) *
      (0.77 + 0.36 * t);
    for (let col = 0; col <= slices; col++) {
      const u = col / slices;
      const theta = THREE.MathUtils.lerp(
        boundary(petal, t),
        boundary(petal + 1, t),
        u,
      );
      const indent =
        0.12 *
        Math.exp(-Math.pow(Math.sin(theta + 0.45) / 0.21, 2)) *
        Math.sin(Math.PI * t);
      const r = radius * (1 + 0.045 * Math.sin(3 * theta + 0.9) - indent);
      const x = 0.82 * r * Math.cos(theta) + 0.15 * (1 - t) * (1 - t);
      const y = (t - 0.5) * 2.1 + 0.045 * Math.cos(2 * theta) * radius;
      const z = 0.62 * r * Math.sin(theta);
      positions.push(x, y, z);
      const seam = Math.pow(Math.abs(2 * u - 1), 18);
      const gold = 0.53 + 0.35 * t + 0.055 * grain(x, y, z) - 0.2 * seam;
      colors.push(0.8 * gold + 0.1, 0.33 * gold + 0.035, 0.055 * gold + 0.009);
      if (row < bands && col < slices) {
        const a = row * (slices + 1) + col,
          b = a + slices + 1;
        faces.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
  }
  const mesh = new THREE.BufferGeometry();
  mesh.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  mesh.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  mesh.setIndex(faces);
  mesh.computeVertexNormals();
  return mesh;
}

// An implicit folded surface forms the endosperm. The uneven lobes merge
// below the surface and the offset ellipsoid removes the camera-facing cavity.
function starch(material: THREE.MeshStandardMaterial) {
  const n = 45;
  const mc = new MarchingCubes(n, material, false, false, 38000);
  mc.isolation = 0;
  const lobes = [
    [-0.29, 0.28, 0.03, 0.42, 0.36, 0.4],
    [0.27, 0.23, 0.08, 0.36, 0.42, 0.36],
    [-0.35, -0.16, 0.08, 0.33, 0.41, 0.34],
    [0.13, -0.23, 0.16, 0.43, 0.32, 0.4],
    [0.03, 0.08, -0.16, 0.49, 0.53, 0.35],
    [-0.17, 0.46, 0.12, 0.24, 0.2, 0.26],
    [0.44, 0.02, -0.04, 0.19, 0.28, 0.27],
    [-0.11, -0.41, -0.09, 0.28, 0.22, 0.25],
  ];
  for (let z = 1; z < n - 1; z++)
    for (let y = 1; y < n - 1; y++)
      for (let x = 1; x < n - 1; x++) {
        const X = (2 * x) / n - 1,
          Y = (2 * y) / n - 1,
          Z = (2 * z) / n - 1;
        let d = 1;
        for (const [cx, cy, cz, rx, ry, rz] of lobes) {
          const distance =
            (Math.hypot((X - cx) / rx, (Y - cy) / ry, (Z - cz) / rz) - 1) *
            Math.min(rx, ry, rz);
          const h = Math.max(0.063 - Math.abs(d - distance), 0) / 0.063;
          d = Math.min(distance, d) - h * h * 0.016;
        }
        d +=
          0.024 * grain(X * 1.8, Y * 1.7, Z * 1.7) +
          0.008 * Math.sin(28 * X + 13 * Y) * Math.cos(26 * Z);
        const cavity =
          (Math.hypot(
            (X - 0.015) / 0.21,
            (Y - 0.08) / 0.19,
            (Z - 0.36) / 0.33,
          ) -
            1) *
          0.2;
        d = Math.max(d, -cavity);
        mc.field[x + n * y + n * n * z] = -d;
      }
  mc.update();
  const count = mc.geometry.drawRange.count;
  const surface = new THREE.BufferGeometry();
  for (const name of ["position", "normal"]) {
    const attribute = mc.geometry.getAttribute(name);
    surface.setAttribute(
      name,
      new THREE.Float32BufferAttribute(attribute.array.slice(0, count * 3), 3),
    );
  }
  const p = surface.getAttribute("position"),
    colors = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const cavityShade =
      Math.exp(-((x - 0.015) ** 2 / 0.04 + (y - 0.08) ** 2 / 0.045)) *
      clamp((0.4 - z) * 2);
    const shade = 0.78 + 0.08 * grain(x * 3, y * 3, z * 3) - 0.67 * cavityShade;
    colors.push(shade, 0.9 * shade - 0.015, 0.71 * shade - 0.03);
  }
  surface.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  mc.geometry.dispose();
  return surface;
}

export function createFracture(
  canvas: HTMLCanvasElement,
  onLost: () => void,
): FractureView {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio || 1, innerWidth < 720 ? 1 : 1.65),
  );
  renderer.setClearColor(0, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(33, 1, 0.05, 30);
  camera.position.set(0, 0, 4.1);
  const environment = new RoomEnvironment();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const reflections = pmrem.fromScene(environment, 0.05);
  scene.environment = reflections.texture;
  scene.environmentIntensity = 0.32;
  environment.dispose();
  pmrem.dispose();
  const key = new THREE.DirectionalLight(0xffead1, 3);
  key.position.set(-3, 4, 4);
  const rim = new THREE.DirectionalLight(0xffae52, 2.2);
  rim.position.set(2, 1, -2);
  const fill = new THREE.HemisphereLight(0xece8db, 0x453327, 0.65);
  scene.add(key, rim, fill);
  const group = new THREE.Group();
  scene.add(group);
  const shellMat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    roughness: 0.35,
    clearcoat: 0.3,
    clearcoatRoughness: 0.4,
  });
  const interiorMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
    roughness: 0.91,
  });
  const shells = [0, 1, 2].map((i) => {
    const mesh = new THREE.Mesh(hull(i), shellMat);
    group.add(mesh);
    return mesh;
  });
  const core = new THREE.Mesh(starch(interiorMat), interiorMat);
  group.add(core);
  const flecks = new THREE.InstancedMesh(
    new THREE.TetrahedronGeometry(0.015),
    shellMat,
    22,
  );
  group.add(flecks);
  const temp = new THREE.Object3D();
  let width = 0,
    height = 0;
  const draw = (p: number) => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    if (w !== width || h !== height) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      width = w;
      height = h;
    }
    const split = smooth(0.2, 0.39, p),
      bloom = smooth(0.26, 0.46, p),
      leap = smooth(0.3, 0.42, p),
      push = smooth(0.32, 0.43, p);
    const turn = smooth(0.09, 0.43, p);
    group.rotation.set(
      -0.12 + 0.25 * turn,
      0.35 - 0.35 * turn,
      -0.66 + 0.73 * turn,
    );
    group.scale.setScalar(0.79 + 0.15 * turn + push * 0.18);
    group.position.set(0, 0.15 * Math.sin(Math.PI * leap) - 0.055 * push, 0);
    for (let i = 0; i < shells.length; i++) {
      const theta = ((i + 0.48) * TAU) / 3,
        petal = shells[i];
      petal.position.set(
        0.56 * Math.cos(theta) * split,
        -0.38 * split,
        0.53 * Math.sin(theta) * split,
      );
      petal.rotation.set(
        0.57 * Math.sin(theta) * split,
        0.22 * Math.sin(2 * theta) * split,
        -0.49 * Math.cos(theta) * split,
      );
      petal.scale.setScalar(1 - 0.17 * split);
    }
    core.scale.setScalar(0.64 + 1.11 * bloom);
    core.position.y = 0.25 * bloom;
    flecks.visible = split > 0;
    for (let i = 0; i < flecks.count; i++) {
      const a = i * 2.39996;
      temp.position.set(
        Math.cos(a) * leap * (0.7 + 0.27 * Math.sin(i)),
        leap * (0.6 + 0.55 * Math.sin(i * 33)) * Math.cos(a * 1.3),
        Math.sin(a) * leap,
      );
      temp.scale.setScalar((0.55 + 0.4 * Math.sin(i * 53)) * split);
      temp.rotation.set(i, leap * 3 + a, leap * 2);
      temp.updateMatrix();
      flecks.setMatrixAt(i, temp.matrix);
    }
    flecks.instanceMatrix.needsUpdate = true;
    renderer.render(scene, camera);
  };
  const lost = (e: Event) => {
    e.preventDefault();
    onLost();
  };
  canvas.addEventListener("webglcontextlost", lost);
  return {
    draw,
    destroy() {
      canvas.removeEventListener("webglcontextlost", lost);
      for (const s of shells) s.geometry.dispose();
      core.geometry.dispose();
      flecks.geometry.dispose();
      flecks.dispose();
      shellMat.dispose();
      interiorMat.dispose();
      reflections.dispose();
      renderer.dispose();
    },
  };
}
