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
 * Иерархия: root(position.x = truckX) ─ chassis ─ wheels[]
 *                                     └ dumpBed ─ sandInBed
 * «Вперёд» = +X. Колёса крутятся вокруг локальной Z.
 */
export interface KamazRefs {
  chassis: THREE.Object3D | null;
  dumpBed: THREE.Object3D | null;
  sandInBed: THREE.Object3D | null;
  wheels: THREE.Object3D[];
  rearWheels: THREE.Object3D[];
  bedFloor: THREE.Object3D | null;
  exhaust: THREE.Object3D | null;
}

const R = layout.kamaz.wheelRadius;
const AXLES = { front: 3.05, rear1: -0.75, rear2: -2.12 };
const TRACK = 1.0; // половина колеи
const BED = { pivotX: -3.05, pivotY: 1.28, length: 4.95, width: 2.42, height: 1.02 };

function Driver({ refs, root }: { refs: RefObject<KamazRefs>; root: RefObject<THREE.Group | null> }) {
  useFrame(() => {
    const r = refs.current;
    if (root.current) root.current.position.x = anim.truckX;
    if (!r) return;
    const spin = -(anim.truckX - layout.kamaz.startX) / R;
    for (const w of r.wheels) w.rotation.z = spin;
    if (r.sandInBed) {
      const s = anim.bedSand;
      r.sandInBed.visible = s > 0.005;
      r.sandInBed.scale.y = Math.max(0.001, s);
    }
    // лёгкая «просадка» рамы при загрузке
    if (r.chassis) r.chassis.position.y = -0.05 * anim.bedSand;
  });
  return null;
}

function useKamazGeometries() {
  return useDisposable(() => {
    const tire = new THREE.CylinderGeometry(R, R, 0.36, 28);
    tire.rotateX(Math.PI / 2);
    const tireDual = new THREE.CylinderGeometry(R, R, 0.7, 28);
    tireDual.rotateX(Math.PI / 2);
    const rim = new THREE.CylinderGeometry(R * 0.55, R * 0.55, 0.06, 10);
    rim.rotateX(Math.PI / 2);
    const hub = new THREE.CylinderGeometry(R * 0.18, R * 0.18, 0.1, 8);
    hub.rotateX(Math.PI / 2);

    // песок в кузове: «шапка» с горкой, основание на y=0, высота ~1.25
    const L = BED.length - 0.22;
    const W = BED.width - 0.18;
    const sand = new THREE.BoxGeometry(L, 1, W, 32, 1, 16);
    sand.translate(0, 0.5, 0);
    const p = sand.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      if (y > 0.99) {
        const nx = p.getX(i) / (L / 2);
        const nz = p.getZ(i) / (W / 2);
        const mound = Math.max(0, 1 - (nx * nx * 0.7 + nz * nz)) * 0.45;
        const ripple = Math.sin(nx * 9) * Math.cos(nz * 7) * 0.025;
        p.setY(i, 0.85 + mound + ripple);
      }
    }
    sand.computeVertexNormals();
    return {
      tire,
      tireDual,
      rim,
      hub,
      sand,
      dispose() {
        [tire, tireDual, rim, hub, sand].forEach((g) => g.dispose());
      },
    };
  });
}

function Wheel({
  x,
  side,
  dual,
  geo,
  wheelRef,
}: {
  x: number;
  side: 1 | -1;
  dual?: boolean;
  geo: ReturnType<typeof useKamazGeometries>;
  wheelRef: (o: THREE.Object3D | null) => void;
}) {
  const w = dual ? 0.7 : 0.36;
  return (
    <group position={[x, R, side * (TRACK + (dual ? 0.12 : 0.02))]}>
      <group ref={wheelRef}>
        <mesh geometry={dual ? geo.tireDual : geo.tire} material={mats.rubber} castShadow receiveShadow />
        <mesh geometry={geo.rim} position-z={side * (w / 2)} material={mats.orangeDark} />
        <mesh geometry={geo.hub} position-z={side * (w / 2 + 0.03)} material={mats.steelLight} />
        {/* «протектор» — метки, чтобы было видно вращение */}
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <mesh key={i} position={[Math.cos((i * Math.PI) / 3) * R * 0.38, Math.sin((i * Math.PI) / 3) * R * 0.38, side * (w / 2 + 0.01)]} material={mats.graphite}>
            <boxGeometry args={[0.06, 0.06, 0.02]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function ProceduralKamaz({ refs }: { refs: RefObject<KamazRefs> }) {
  const geo = useKamazGeometries();
  const chassis = useRef<THREE.Group>(null);
  const bed = useRef<THREE.Group>(null);
  const sand = useRef<THREE.Mesh>(null);
  const bedFloor = useRef<THREE.Object3D>(null);
  const exhaust = useRef<THREE.Object3D>(null);
  const wheels = useRef<THREE.Object3D[]>([]);
  const rear = useRef<THREE.Object3D[]>([]);

  const wheelDefs = useMemo(
    () =>
      [
        { x: AXLES.front, dual: false },
        { x: AXLES.rear1, dual: true },
        { x: AXLES.rear2, dual: true },
      ].flatMap((a) => ([1, -1] as const).map((side) => ({ ...a, side }))),
    [],
  );

  useLayoutEffect(() => {
    refs.current = {
      chassis: chassis.current,
      dumpBed: bed.current,
      sandInBed: sand.current,
      wheels: wheels.current.filter(Boolean),
      rearWheels: rear.current.filter(Boolean),
      bedFloor: bedFloor.current,
      exhaust: exhaust.current,
    };
  }, [refs]);

  const ribs = useMemo(() => [0.6, 1.5, 2.4, 3.3, 4.2], []);

  return (
    <group>
      {wheelDefs.map((w, i) => (
        <Wheel
          key={i}
          x={w.x}
          side={w.side}
          dual={w.dual}
          geo={geo}
          wheelRef={(o) => {
            if (o) {
              wheels.current[i] = o;
              if (w.dual && w.x === AXLES.rear2) rear.current[w.side === 1 ? 0 : 1] = o;
            }
          }}
        />
      ))}

      <group ref={chassis} name="chassis">
        {/* рама */}
        {[-0.45, 0.45].map((z) => (
          <mesh key={z} position={[0.2, 0.92, z]} material={mats.graphite} castShadow>
            <boxGeometry args={[6.9, 0.26, 0.16]} />
          </mesh>
        ))}
        {/* мосты */}
        {Object.values(AXLES).map((x) => (
          <mesh key={x} position={[x, R, 0]} rotation-x={Math.PI / 2} material={mats.steel}>
            <cylinderGeometry args={[0.1, 0.1, 2.0, 10]} />
          </mesh>
        ))}
        {/* крылья задних колёс */}
        {[1, -1].map((s) => (
          <mesh key={s} position={[-1.43, 1.2, s * 1.12]} material={mats.graphite} castShadow>
            <boxGeometry args={[2.9, 0.06, 0.82]} />
          </mesh>
        ))}
        {/* топливный бак и ящик АКБ */}
        <mesh position={[1.45, 0.82, 0.78]} rotation-z={Math.PI / 2} material={mats.steelLight} castShadow>
          <cylinderGeometry args={[0.3, 0.3, 1.1, 18]} />
        </mesh>
        <mesh position={[1.45, 0.8, -0.78]} material={mats.graphite} castShadow>
          <boxGeometry args={[0.9, 0.5, 0.5]} />
        </mesh>
        {/* выхлоп */}
        <mesh position={[2.18, 2.2, -0.95]} material={mats.steel} castShadow>
          <cylinderGeometry args={[0.07, 0.07, 1.6, 10]} />
        </mesh>
        <object3D ref={exhaust} position={[2.18, 3.05, -0.95]} />

        {/* ===== кабина (бескапотная) ===== */}
        <group position={[3.3, 0, 0]}>
          <RoundedBox args={[1.75, 1.85, 2.4]} radius={0.14} smoothness={4} position={[0.1, 2.12, 0]} material={mats.orange} castShadow receiveShadow />
          {/* козырёк/спойлер */}
          <RoundedBox args={[1.2, 0.32, 2.3]} radius={0.1} smoothness={3} position={[-0.15, 3.2, 0]} material={mats.orange} castShadow />
          {/* лобовое */}
          <mesh position={[0.98, 2.5, 0]} rotation-z={0.08} material={mats.glass}>
            <boxGeometry args={[0.04, 0.78, 2.08]} />
          </mesh>
          {/* боковые окна */}
          {[1, -1].map((s) => (
            <mesh key={s} position={[0.42, 2.48, s * 1.205]} material={mats.glass}>
              <boxGeometry args={[0.8, 0.72, 0.03]} />
            </mesh>
          ))}
          {/* решётка */}
          <mesh position={[0.98, 1.62, 0]} material={mats.graphite}>
            <boxGeometry args={[0.04, 0.55, 1.55]} />
          </mesh>
          {[0, 1, 2, 3].map((i) => (
            <mesh key={i} position={[1.0, 1.42 + i * 0.13, 0]} material={mats.steelLight}>
              <boxGeometry args={[0.02, 0.03, 1.45]} />
            </mesh>
          ))}
          {/* бампер и фары */}
          <mesh position={[1.08, 0.98, 0]} material={mats.steel} castShadow>
            <boxGeometry args={[0.28, 0.34, 2.46]} />
          </mesh>
          {[1, -1].map((s) => (
            <mesh key={s} position={[1.23, 1.02, s * 0.92]} material={mats.headlight}>
              <boxGeometry args={[0.03, 0.16, 0.32]} />
            </mesh>
          ))}
          {/* зеркала */}
          {[1, -1].map((s) => (
            <group key={s} position={[0.85, 2.55, s * 1.42]}>
              <mesh material={mats.graphite}>
                <boxGeometry args={[0.08, 0.38, 0.18]} />
              </mesh>
            </group>
          ))}
          {/* крылья передних колёс */}
          {[1, -1].map((s) => (
            <mesh key={s} position={[-0.25, 1.24, s * 1.05]} material={mats.graphite} castShadow>
              <boxGeometry args={[1.25, 0.1, 0.55]} />
            </mesh>
          ))}
          {/* ступеньки */}
          {[1, -1].map((s) => (
            <mesh key={s} position={[0.25, 0.85, s * 1.15]} material={mats.steelLight}>
              <boxGeometry args={[0.45, 0.05, 0.22]} />
            </mesh>
          ))}
        </group>

        {/* ===== dumpBed: кузов ===== */}
        <group ref={bed} name="dumpBed" position={[BED.pivotX, BED.pivotY, 0]}>
          {/* надрамник */}
          {[-0.45, 0.45].map((z) => (
            <mesh key={z} position={[BED.length / 2, -0.1, z]} material={mats.steel}>
              <boxGeometry args={[BED.length, 0.18, 0.18]} />
            </mesh>
          ))}
          <mesh position={[BED.length / 2, 0.06, 0]} material={mats.orangeDark} castShadow receiveShadow>
            <boxGeometry args={[BED.length, 0.12, BED.width]} />
          </mesh>
          {[1, -1].map((s) => (
            <group key={s}>
              <mesh position={[BED.length / 2, BED.height / 2 + 0.06, s * (BED.width / 2 - 0.05)]} material={mats.orange} castShadow receiveShadow>
                <boxGeometry args={[BED.length, BED.height, 0.1]} />
              </mesh>
              {/* рёбра жёсткости */}
              {ribs.map((x) => (
                <mesh key={x} position={[x, BED.height / 2 + 0.06, s * (BED.width / 2 + 0.02)]} material={mats.orangeDark} castShadow>
                  <boxGeometry args={[0.09, BED.height, 0.06]} />
                </mesh>
              ))}
              <mesh position={[BED.length / 2, BED.height + 0.08, s * (BED.width / 2)]} material={mats.orangeDark}>
                <boxGeometry args={[BED.length, 0.08, 0.16]} />
              </mesh>
            </group>
          ))}
          {/* передний борт + козырёк над кабиной */}
          <mesh position={[BED.length - 0.06, BED.height / 2 + 0.22, 0]} material={mats.orange} castShadow>
            <boxGeometry args={[0.12, BED.height + 0.32, BED.width]} />
          </mesh>
          <mesh position={[BED.length + 0.25, BED.height + 0.36, 0]} rotation-z={-0.12} material={mats.orangeDark} castShadow>
            <boxGeometry args={[0.7, 0.07, BED.width]} />
          </mesh>
          {/* задний борт */}
          <mesh position={[0.05, BED.height / 2 + 0.06, 0]} material={mats.orange} castShadow>
            <boxGeometry args={[0.1, BED.height, BED.width]} />
          </mesh>
          {[1, -1].map((s) => (
            <mesh key={s} position={[-0.02, 0.18, s * 0.95]} material={mats.taillight}>
              <boxGeometry args={[0.04, 0.12, 0.26]} />
            </mesh>
          ))}
          <object3D ref={bedFloor} name="bedFloor" position={[BED.length / 2, 0.12, 0]} />
          {/* песок в кузове */}
          <mesh ref={sand} name="sandInBed" geometry={geo.sand} position={[BED.length / 2 - 0.02, 0.12, 0]} material={mats.sand} castShadow receiveShadow visible={false} />
        </group>
      </group>
    </group>
  );
}

function GlbKamaz({ path, refs }: { path: string; refs: RefObject<KamazRefs> }) {
  const { scene } = useGLTF(path);
  const cloned = useMemo(() => scene.clone(true), [scene]);
  const n = models.kamaz.nodes;
  useLayoutEffect(() => {
    const find = (name: string) => cloned.getObjectByName(name) ?? null;
    const wheels: THREE.Object3D[] = [];
    cloned.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
      if (o.name.toLowerCase().startsWith(n.wheelPrefix.toLowerCase())) wheels.push(o);
    });
    refs.current = {
      chassis: find(n.chassis),
      dumpBed: find(n.dumpBed),
      sandInBed: find(n.sandInBed),
      wheels,
      rearWheels: wheels.slice(-2),
      bedFloor: find(n.sandInBed) ?? find(n.dumpBed),
      exhaust: find(n.exhaust),
    };
  }, [cloned, n, refs]);
  return <primitive object={cloned} />;
}

export function KamazRig() {
  const root = useRef<THREE.Group>(null);
  const refs = useRef<KamazRefs>({ chassis: null, dumpBed: null, sandInBed: null, wheels: [], rearWheels: [], bedFloor: null, exhaust: null });
  const slot = models.kamaz;

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      rigRegistry.bedFloor = refs.current.bedFloor;
      rigRegistry.rearWheels = refs.current.rearWheels;
      rigRegistry.exhaust = refs.current.exhaust;
    });
    return () => {
      cancelAnimationFrame(id);
      rigRegistry.bedFloor = null;
      rigRegistry.rearWheels = [];
      rigRegistry.exhaust = null;
    };
  }, []);

  return (
    <group ref={root} position={[layout.kamaz.startX, 0, layout.kamaz.z]}>
      <Driver refs={refs} root={root} />
      <group position={slot.position} rotation={slot.rotation} scale={slot.scale}>
        {slot.path ? <GlbKamaz path={slot.path} refs={refs} /> : <ProceduralKamaz refs={refs} />}
      </group>
    </group>
  );
}
