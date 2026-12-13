import { useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { layout, models } from '../../config/sceneConfig';
import { anim } from '../../animation/animState';
import { rigRegistry } from '../../animation/rigRegistry';
import { mats } from '../materials';
import { useDisposable } from '../useDisposable';

/**
 * Иерархия (одинакова для процедурной модели и для .glb):
 *   base ─ cab (Y) ─ boom (X) ─ arm (X) ─ bucket (X) ─ sandInBucket
 * «Вперёд» у башни — локальная +Z.
 */
export interface ExcavatorRefs {
  cab: THREE.Object3D | null;
  boom: THREE.Object3D | null;
  arm: THREE.Object3D | null;
  bucket: THREE.Object3D | null;
  sandInBucket: THREE.Object3D | null;
  bucketMouth: THREE.Object3D | null;
}

/** Применяет каналы anim к суставам. Монтируется ПЕРВЫМ ребёнком рига, чтобы
 *  отработать раньше гидроцилиндров в том же кадре. */
function PoseDriver({ refs }: { refs: RefObject<ExcavatorRefs> }) {
  useFrame(() => {
    const r = refs.current;
    if (!r) return;
    if (r.cab) r.cab.rotation.y = anim.cabYaw;
    if (r.boom) r.boom.rotation.x = anim.boom;
    if (r.arm) r.arm.rotation.x = anim.arm;
    if (r.bucket) r.bucket.rotation.x = anim.bucket;
    if (r.sandInBucket) {
      const s = anim.bucketSand;
      r.sandInBucket.visible = s > 0.01;
      r.sandInBucket.scale.setScalar(Math.max(0.001, 0.35 + 0.65 * s));
      r.sandInBucket.scale.y = Math.max(0.001, s);
    }
  });
  return null;
}

// ------------------------------------------------------------------
// Геометрия профилей (экструзия с фаской)
// ------------------------------------------------------------------

/** Профиль в плоскости (z, y) → экструзия по X, центрированная по толщине */
function extrudeProfile(points: Array<[number, number]>, thickness: number, bevel = 0.04) {
  const shape = new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(z, y)));
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: thickness - bevel * 2,
    bevelEnabled: true,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 2,
    curveSegments: 6,
  });
  // shape.x → +Z, глубина экструзии → -X
  g.rotateY(-Math.PI / 2);
  g.translate((thickness - bevel * 2) / 2, 0, 0);
  g.computeVertexNormals();
  return g;
}

const BOOM_TIP: [number, number] = [5.2, 0.25];
const ARM_LEN = 3.2;

function useExcavatorGeometries() {
  return useDisposable(() => {
    const boom = extrudeProfile(
      [
        [-0.35, -0.32],
        [0.4, -0.38],
        [2.55, 0.62],
        [5.45, 0.0],
        [5.5, 0.45],
        [2.75, 1.32],
        [0.1, 0.42],
        [-0.38, 0.3],
      ],
      0.52,
      0.05,
    );
    const arm = extrudeProfile(
      [
        [-0.8, 0.32],
        [-0.55, 0.72],
        [0.45, 0.46],
        [3.35, 0.14],
        [3.38, -0.16],
        [0.3, -0.38],
        [-0.62, -0.12],
      ],
      0.4,
      0.04,
    );

    // Ковш: оболочка-дуга + боковины
    const C = new THREE.Vector2(0.52, -0.04);
    const Ro = 0.62;
    const Ri = 0.54;
    const a0 = THREE.MathUtils.degToRad(160);
    const a1 = THREE.MathUtils.degToRad(-72);
    const N = 22;
    const outer: THREE.Vector2[] = [];
    const inner: THREE.Vector2[] = [];
    for (let i = 0; i <= N; i++) {
      const a = a0 + ((a1 - a0) * i) / N;
      outer.push(new THREE.Vector2(C.x + Math.cos(a) * Ro, C.y + Math.sin(a) * Ro));
      inner.push(new THREE.Vector2(C.x + Math.cos(a) * Ri, C.y + Math.sin(a) * Ri));
    }
    const shellShape = new THREE.Shape([...outer, ...inner.reverse()]);
    const W = 1.12;
    const shell = new THREE.ExtrudeGeometry(shellShape, {
      depth: W,
      bevelEnabled: true,
      bevelSize: 0.015,
      bevelThickness: 0.015,
      bevelSegments: 1,
    });
    shell.rotateY(-Math.PI / 2);
    shell.translate(W / 2, 0, 0);
    shell.computeVertexNormals();

    const sideShape = new THREE.Shape(outer);
    const side = new THREE.ExtrudeGeometry(sideShape, { depth: 0.05, bevelEnabled: false });
    side.rotateY(-Math.PI / 2);
    side.computeVertexNormals();

    const teethTip = outer[outer.length - 1];
    const sand = new THREE.SphereGeometry(0.5, 20, 14);
    sand.scale(1.02, 0.72, 0.9);
    const cylinder = new THREE.CylinderGeometry(1, 1, 1, 14);
    cylinder.translate(0, 0.5, 0);
    const roller = new THREE.CylinderGeometry(0.17, 0.17, 0.12, 16);
    roller.rotateZ(Math.PI / 2);
    const sprocket = new THREE.CylinderGeometry(0.42, 0.42, 0.18, 12);
    sprocket.rotateZ(Math.PI / 2);

    return {
      boom,
      arm,
      shell,
      side,
      sand,
      cylinder,
      roller,
      sprocket,
      teethTip: [teethTip.x, teethTip.y] as [number, number],
      bucketWidth: W,
      bucketCenter: [C.x, C.y] as [number, number],
      dispose() {
        [boom, arm, shell, side, sand, cylinder, roller, sprocket].forEach((g) => g.dispose());
      },
    };
  });
}

// ------------------------------------------------------------------
// Гидроцилиндр между двумя якорями
// ------------------------------------------------------------------

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

function Hydraulic({
  from,
  to,
  geometry,
  radius = 0.09,
}: {
  from: RefObject<THREE.Object3D | null>;
  to: RefObject<THREE.Object3D | null>;
  geometry: THREE.BufferGeometry;
  radius?: number;
}) {
  const barrel = useRef<THREE.Mesh>(null);
  const rod = useRef<THREE.Mesh>(null);
  const root = useRef<THREE.Group>(null);

  useFrame(() => {
    const g = root.current;
    const f = from.current;
    const t = to.current;
    if (!g || !f || !t || !barrel.current || !rod.current) return;
    f.updateWorldMatrix(true, false);
    t.updateWorldMatrix(true, false);
    g.updateWorldMatrix(true, false);
    g.worldToLocal(f.getWorldPosition(_a));
    g.worldToLocal(t.getWorldPosition(_b));
    _dir.subVectors(_b, _a);
    const len = _dir.length();
    _dir.normalize();
    barrel.current.position.copy(_a);
    barrel.current.quaternion.setFromUnitVectors(_up, _dir);
    barrel.current.scale.set(radius, len * 0.62, radius);
    rod.current.position.copy(_b);
    rod.current.quaternion.setFromUnitVectors(_up, _dir.negate());
    rod.current.scale.set(radius * 0.5, len * 0.6, radius * 0.5);
  });

  return (
    <group ref={root}>
      <mesh ref={barrel} geometry={geometry} material={mats.steel} castShadow />
      <mesh ref={rod} geometry={geometry} material={mats.chrome} castShadow />
    </group>
  );
}

// ------------------------------------------------------------------
// Процедурная модель
// ------------------------------------------------------------------

function ProceduralExcavator({ refs }: { refs: RefObject<ExcavatorRefs> }) {
  const geo = useExcavatorGeometries();
  const cab = useRef<THREE.Group>(null);
  const boom = useRef<THREE.Group>(null);
  const arm = useRef<THREE.Group>(null);
  const bucket = useRef<THREE.Group>(null);
  const sand = useRef<THREE.Mesh>(null);
  const mouth = useRef<THREE.Object3D>(null);

  // якоря гидроцилиндров
  const aBoomBase = useRef<THREE.Object3D>(null);
  const aBoomRod = useRef<THREE.Object3D>(null);
  const aArmBase = useRef<THREE.Object3D>(null);
  const aArmRod = useRef<THREE.Object3D>(null);
  const aBucketBase = useRef<THREE.Object3D>(null);
  const aBucketRod = useRef<THREE.Object3D>(null);

  useLayoutEffect(() => {
    refs.current = {
      cab: cab.current,
      boom: boom.current,
      arm: arm.current,
      bucket: bucket.current,
      sandInBucket: sand.current,
      bucketMouth: mouth.current,
    };
  }, [refs]);

  const rollersZ = useMemo(() => [-1.45, -0.72, 0, 0.72, 1.45], []);
  const [cx, cy] = geo.bucketCenter;
  const [tx, ty] = geo.teethTip;

  return (
    <group>
      {/* ===== base: гусеничная тележка ===== */}
      <group name="base">
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 1.28, 0, 0]}>
            <RoundedBox args={[0.78, 0.88, 4.5]} radius={0.36} smoothness={4} position-y={0.44} material={mats.rubber} castShadow receiveShadow />
            <mesh position={[0, 0.46, 0]} material={mats.steel} castShadow>
              <boxGeometry args={[0.82, 0.34, 3.3]} />
            </mesh>
            {rollersZ.map((z) => (
              <mesh key={z} geometry={geo.roller} position={[s * 0.42, 0.24, z]} material={mats.steelLight} />
            ))}
            <mesh geometry={geo.sprocket} position={[s * 0.36, 0.45, -1.82]} material={mats.steelLight} />
            <mesh geometry={geo.sprocket} position={[s * 0.36, 0.45, 1.82]} material={mats.steel} />
          </group>
        ))}
        <mesh position-y={0.72} material={mats.steel} castShadow>
          <boxGeometry args={[1.9, 0.42, 2.4]} />
        </mesh>
        <mesh position-y={1.02} material={mats.graphite} castShadow>
          <cylinderGeometry args={[0.95, 1.0, 0.24, 28]} />
        </mesh>
      </group>

      {/* ===== cab: поворотная платформа ===== */}
      <group ref={cab} name="cab" position-y={1.14}>
        <RoundedBox args={[2.8, 0.55, 3.5]} radius={0.12} smoothness={3} position={[0, 0.3, -0.35]} material={mats.yellow} castShadow receiveShadow />
        {/* противовес */}
        <RoundedBox args={[2.8, 0.95, 0.85]} radius={0.3} smoothness={4} position={[0, 0.88, -1.78]} material={mats.yellow} castShadow />
        <mesh position={[0, 0.88, -2.2]} material={mats.stripes}>
          <boxGeometry args={[2.2, 0.22, 0.04]} />
        </mesh>
        {/* капот двигателя */}
        <RoundedBox args={[1.45, 0.78, 1.7]} radius={0.1} smoothness={3} position={[0.62, 0.95, -0.78]} material={mats.yellow} castShadow />
        {[-0.2, 0, 0.2].map((z) => (
          <mesh key={z} position={[0.62, 1.345, -0.78 + z * 2]} material={mats.graphite}>
            <boxGeometry args={[1.1, 0.02, 0.12]} />
          </mesh>
        ))}
        <mesh position={[1.0, 1.62, -1.05]} material={mats.steel} castShadow>
          <cylinderGeometry args={[0.065, 0.065, 0.75, 12]} />
        </mesh>
        {/* кабина */}
        <group position={[-0.78, 0.57, 0.6]}>
          <RoundedBox args={[1.05, 1.72, 1.5]} radius={0.08} smoothness={3} position-y={0.86} material={mats.yellow} castShadow />
          <mesh position={[0, 1.0, 0.755]} material={mats.glass}>
            <boxGeometry args={[0.88, 1.18, 0.03]} />
          </mesh>
          <mesh position={[-0.53, 1.0, 0.05]} material={mats.glass}>
            <boxGeometry args={[0.03, 1.12, 1.22]} />
          </mesh>
          <mesh position={[0.53, 1.12, 0.2]} material={mats.glass}>
            <boxGeometry args={[0.03, 0.85, 0.9]} />
          </mesh>
          <mesh position={[0, 1.76, 0.05]} material={mats.graphite} castShadow>
            <boxGeometry args={[1.12, 0.06, 1.58]} />
          </mesh>
          {/* фары на крыше */}
          {[-0.3, 0.3].map((x) => (
            <mesh key={x} position={[x, 1.82, 0.7]} material={mats.headlight}>
              <boxGeometry args={[0.16, 0.1, 0.06]} />
            </mesh>
          ))}
        </group>
        {/* кронштейн стрелы */}
        <mesh position={[0.15, 0.72, 1.0]} material={mats.steel} castShadow>
          <boxGeometry args={[0.72, 0.5, 0.7]} />
        </mesh>
        <object3D ref={aBoomBase} position={[0.15, 0.45, 1.55]} />

        {/* ===== boom: стрела ===== */}
        <group ref={boom} name="boom" position={[0.15, 0.82, 1.05]}>
          <mesh geometry={geo.boom} material={mats.yellow} castShadow />
          <object3D ref={aBoomRod} position={[0, -0.05, 2.15]} />
          <object3D ref={aArmBase} position={[0, 1.42, 2.55]} />

          {/* ===== arm: рукоять ===== */}
          <group ref={arm} name="arm" position={[0, BOOM_TIP[1], BOOM_TIP[0]]}>
            <mesh geometry={geo.arm} material={mats.yellow} castShadow />
            <mesh position={[0, 0, 0]} rotation-z={Math.PI / 2} material={mats.steelLight}>
              <cylinderGeometry args={[0.13, 0.13, 0.62, 14]} />
            </mesh>
            <object3D ref={aArmRod} position={[0, 0.66, -0.62]} />
            <object3D ref={aBucketBase} position={[0, 0.42, 0.7]} />

            {/* ===== bucket: ковш ===== */}
            <group ref={bucket} name="bucket" position={[0, 0, ARM_LEN]}>
              <mesh rotation-z={Math.PI / 2} material={mats.steelLight}>
                <cylinderGeometry args={[0.1, 0.1, 0.56, 14]} />
              </mesh>
              <mesh geometry={geo.shell} material={mats.steel} castShadow />
              <mesh geometry={geo.side} position-x={geo.bucketWidth / 2 + 0.05} material={mats.steel} castShadow />
              <mesh geometry={geo.side} position-x={-geo.bucketWidth / 2} material={mats.steel} castShadow />
              {/* зубья */}
              {[-0.44, -0.22, 0, 0.22, 0.44].map((x) => (
                <mesh key={x} position={[x, ty - 0.08, tx - 0.05]} rotation-x={-0.9} material={mats.steelLight} castShadow>
                  <boxGeometry args={[0.1, 0.07, 0.22]} />
                </mesh>
              ))}
              {/* песок в ковше */}
              <mesh ref={sand} name="sandInBucket" geometry={geo.sand} position={[0, cy - 0.12, cx + 0.05]} rotation-x={0.75} material={mats.sand} castShadow visible={false} />
              {/* точка «рта» ковша — отсюда сыплются частицы */}
              <object3D ref={mouth} name="bucketMouth" position={[0, (ty + 0.15) / 2 - 0.1, (tx + 0) / 2 + 0.05]} />
              <object3D ref={aBucketRod} position={[0, 0.32, 0.1]} />
            </group>
          </group>
        </group>

        {/* гидроцилиндры — в пространстве платформы */}
        <Hydraulic from={aBoomBase} to={aBoomRod} geometry={geo.cylinder} radius={0.12} />
        <Hydraulic from={aArmBase} to={aArmRod} geometry={geo.cylinder} radius={0.1} />
        <Hydraulic from={aBucketBase} to={aBucketRod} geometry={geo.cylinder} radius={0.08} />
      </group>
    </group>
  );
}

// ------------------------------------------------------------------
// .glb-модель: ищем узлы по именам из конфига
// ------------------------------------------------------------------

function GlbExcavator({ path, refs }: { path: string; refs: RefObject<ExcavatorRefs> }) {
  const { scene } = useGLTF(path);
  const cloned = useMemo(() => scene.clone(true), [scene]);
  const n = models.excavator.nodes;
  useLayoutEffect(() => {
    const find = (name: string) => cloned.getObjectByName(name) ?? null;
    cloned.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    refs.current = {
      cab: find(n.cab),
      boom: find(n.boom),
      arm: find(n.arm),
      bucket: find(n.bucket),
      sandInBucket: find(n.sandInBucket),
      bucketMouth: find(n.bucketMouth) ?? find(n.bucket),
    };
  }, [cloned, n, refs]);
  return <primitive object={cloned} />;
}

export function ExcavatorRig() {
  const refs = useRef<ExcavatorRefs>({ cab: null, boom: null, arm: null, bucket: null, sandInBucket: null, bucketMouth: null });
  const slot = models.excavator;

  useEffect(() => {
    // регистрируем якорь для частиц после монтирования модели
    const id = requestAnimationFrame(() => {
      rigRegistry.bucketMouth = refs.current.bucketMouth;
    });
    return () => {
      cancelAnimationFrame(id);
      rigRegistry.bucketMouth = null;
    };
  }, []);

  return (
    <group position={layout.excavator.position}>
      <PoseDriver refs={refs} />
      <group position={slot.position} rotation={slot.rotation} scale={slot.scale}>
        {slot.path ? <GlbExcavator path={slot.path} refs={refs} /> : <ProceduralExcavator refs={refs} />}
      </group>
    </group>
  );
}
