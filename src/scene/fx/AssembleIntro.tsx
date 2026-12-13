import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js';

/**
 * Интро первого экрана: техника, куча песка и ограждения «собираются» из песчинок.
 * Объекты сцены, помеченные группой с name="assemble", на время сборки скрыты;
 * их поверхность заранее разбирается на точки, точки слетаются на свои места,
 * после чего настоящие модели проявляются, а песчинки осыпаются и гаснут.
 */
export const ASSEMBLE_GROUP = 'assemble';

const FLY = 1.5; // сек, полёт одной песчинки
const SPREAD = 1.6; // сек, разброс стартов (снизу вверх)
const FADE = 0.8; // сек, растворение песчинок после проявления моделей
const GOLD = new THREE.Color('#ffc20e');

function dotTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d')!;
  const grd = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.5, 'rgba(255,255,255,0.85)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 32, 32);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function localArea(geo: THREE.BufferGeometry) {
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const idx = geo.index;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const tri = new THREE.Triangle();
  const n = idx ? idx.count : pos.count;
  let area = 0;
  for (let i = 0; i < n; i += 3) {
    const i0 = idx ? idx.getX(i) : i, i1 = idx ? idx.getX(i + 1) : i + 1, i2 = idx ? idx.getX(i + 2) : i + 2;
    a.fromBufferAttribute(pos, i0); b.fromBufferAttribute(pos, i1); c.fromBufferAttribute(pos, i2);
    area += tri.set(a, b, c).getArea();
  }
  return area;
}

type Data = {
  start: Float32Array;
  ctrl: Float32Array;
  target: Float32Array;
  delay: Float32Array;
  color: Float32Array; // целевой цвет
  pos: Float32Array;
  col: Float32Array;
  count: number;
};

export function AssembleIntro({ count, enabled }: { count: number; enabled: boolean }) {
  const scene = useThree((s) => s.scene);
  const pointsRef = useRef<THREE.Points>(null);
  const state = useRef<{ phase: 'wait' | 'fly' | 'fade' | 'done'; frames: number; t: number; data: Data | null; groups: THREE.Object3D[] }>({
    phase: enabled ? 'wait' : 'done', frames: 0, t: 0, data: null, groups: [],
  });

  const geo = useMemo(() => new THREE.BufferGeometry(), []);
  const mat = useMemo(
    () => new THREE.PointsMaterial({ size: 0.095, sizeAttenuation: true, vertexColors: true, map: dotTexture(), transparent: true, depthWrite: false, opacity: 1 }),
    [],
  );
  useEffect(() => () => { geo.dispose(); mat.map?.dispose(); mat.dispose(); }, [geo, mat]);

  // скрываем модели сразу, чтобы они не мелькнули до начала сборки
  useEffect(() => {
    if (!enabled) return;
    const groups: THREE.Object3D[] = [];
    scene.traverse((o) => { if (o.name === ASSEMBLE_GROUP) groups.push(o); });
    groups.forEach((g) => (g.visible = false));
    state.current.groups = groups;
    return () => groups.forEach((g) => (g.visible = true));
  }, [enabled, scene]);

  function build(): Data | null {
    const s = state.current;
    if (!s.groups.length) return null;
    scene.updateMatrixWorld(true);
    const meshes: { m: THREE.Mesh; area: number }[] = [];
    s.groups.forEach((g) =>
      g.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh || (m as unknown as THREE.InstancedMesh).isInstancedMesh || !m.geometry?.attributes.position) return;
        // невидимые части (например, песок в ковше на старте) пропускаем
        let v: THREE.Object3D | null = m, ok = true;
        while (v && v !== g) { if (!v.visible) { ok = false; break; } v = v.parent; }
        if (!ok || m.scale.lengthSq() < 1e-6) return;
        const e = m.matrixWorld.elements;
        const det = Math.abs(e[0] * (e[5] * e[10] - e[6] * e[9]) - e[4] * (e[1] * e[10] - e[2] * e[9]) + e[8] * (e[1] * e[6] - e[2] * e[5]));
        const area = localArea(m.geometry) * Math.pow(det, 2 / 3);
        if (area > 1e-4) meshes.push({ m, area });
      }),
    );
    const total = meshes.reduce((a, b) => a + b.area, 0);
    if (!total) return null;

    const start = new Float32Array(count * 3), ctrl = new Float32Array(count * 3), target = new Float32Array(count * 3);
    const delay = new Float32Array(count), color = new Float32Array(count * 3);
    const p = new THREE.Vector3(), col = new THREE.Color();
    let k = 0, minY = Infinity, maxY = -Infinity;
    meshes.forEach(({ m, area }, mi) => {
      const n = mi === meshes.length - 1 ? count - k : Math.round((area / total) * count);
      if (n <= 0) return;
      const sampler = new MeshSurfaceSampler(m).build();
      const mm = Array.isArray(m.material) ? m.material[0] : m.material;
      const base = (mm as THREE.MeshStandardMaterial).color ?? col.set('#c9b48a');
      for (let j = 0; j < n && k < count; j++, k++) {
        sampler.sample(p);
        p.applyMatrix4(m.matrixWorld);
        target.set([p.x, p.y, p.z], k * 3);
        col.copy(base).offsetHSL(0, 0, (Math.random() - 0.5) * 0.08);
        color.set([col.r, col.g, col.b], k * 3);
        minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
      }
    });
    const n = k;
    for (let i = 0; i < n; i++) {
      const tx = target[i * 3], ty = target[i * 3 + 1], tz = target[i * 3 + 2];
      // старт — песчаный вихрь вокруг площадки
      const ang = Math.random() * Math.PI * 2, r = 16 + Math.random() * 22;
      start.set([tx * 0.3 + Math.cos(ang) * r, -1 + Math.random() * 14, tz * 0.3 + Math.sin(ang) * r - 4], i * 3);
      // контрольная точка дуги: над целью, с закруткой
      const a2 = ang + 1.4;
      ctrl.set([tx + Math.cos(a2) * 6, ty + 5 + Math.random() * 6, tz + Math.sin(a2) * 6], i * 3);
      const h = (ty - minY) / Math.max(0.001, maxY - minY);
      delay[i] = h * SPREAD * 0.75 + Math.random() * SPREAD * 0.35;
    }
    return { start, ctrl, target, delay, color, pos: new Float32Array(n * 3), col: new Float32Array(n * 3), count: n };
  }

  useFrame((_, dtRaw) => {
    const s = state.current;
    if (s.phase === 'done') return;
    // реальное время (с ограничением): на медленном устройстве сборка не затягивается
    const dt = Math.min(dtRaw, 0.1);

    if (s.phase === 'wait') {
      // ждём пару кадров, чтобы позы техники применились
      if (++s.frames < 3) return;
      s.data = build();
      if (!s.data) { finish(); return; }
      geo.setAttribute('position', new THREE.BufferAttribute(s.data.pos, 3).setUsage(THREE.DynamicDrawUsage));
      geo.setAttribute('color', new THREE.BufferAttribute(s.data.col, 3).setUsage(THREE.DynamicDrawUsage));
      geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 2, 0), 80);
      s.phase = 'fly';
      s.t = 0;
    }

    const d = s.data!;
    s.t += dt * (import.meta.env.DEV ? ((window as unknown as { __asmSpeed?: number }).__asmSpeed ?? 1) : 1);

    if (s.phase === 'fly') {
      const { start, ctrl, target, delay, color, pos, col } = d;
      let landed = true;
      for (let i = 0; i < d.count; i++) {
        let t = (s.t - delay[i]) / FLY;
        if (t < 1) landed = false;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const e = 1 - Math.pow(1 - t, 3);
        const u = 1 - e;
        const i3 = i * 3;
        // квадратичная кривая Безье: старт → контроль → цель
        for (let c = 0; c < 3; c++) pos[i3 + c] = u * u * start[i3 + c] + 2 * u * e * ctrl[i3 + c] + e * e * target[i3 + c];
        // в полёте — золотистый блеск, на месте — цвет детали
        const g = 1 - e;
        col[i3] = color[i3] + (GOLD.r - color[i3]) * g;
        col[i3 + 1] = color[i3 + 1] + (GOLD.g - color[i3 + 1]) * g;
        col[i3 + 2] = color[i3 + 2] + (GOLD.b - color[i3 + 2]) * g;
      }
      geo.attributes.position.needsUpdate = true;
      geo.attributes.color.needsUpdate = true;
      if (landed) {
        s.groups.forEach((g) => (g.visible = true));
        s.phase = 'fade';
        s.t = 0;
      }
      return;
    }

    if (s.phase === 'fade') {
      const f = Math.min(1, s.t / FADE);
      mat.opacity = 1 - f;
      mat.size = 0.095 * (1 - f * 0.6);
      // песчинки чуть осыпаются вниз
      const { pos } = d;
      for (let i = 0; i < d.count; i++) pos[i * 3 + 1] -= dt * (0.4 + (i % 7) * 0.15);
      geo.attributes.position.needsUpdate = true;
      if (f >= 1) finish();
    }
  });

  function finish() {
    const s = state.current;
    s.groups.forEach((g) => (g.visible = true));
    s.phase = 'done';
    s.data = null;
    if (pointsRef.current) pointsRef.current.visible = false;
  }

  if (!enabled) return null;
  return <points ref={pointsRef} geometry={geo} material={mat} frustumCulled={false} renderOrder={5} />;
}
