import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { layout, models } from '../config/sceneConfig';
import { anim } from '../animation/animState';
import { mats } from './materials';
import { useDisposable } from './useDisposable';

const { radius: R, height: H } = layout.sandPile;

/** Детерминированный «шум» для формы кучи */
function hash(x: number, z: number) {
  const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453;
  return s - Math.floor(s);
}

/** Высота кучи (в её локальных координатах, без масштаба) — используется и частицами. */
export function pileProfile(x: number, z: number) {
  // слегка вытянутая, с асимметричной вершиной
  const dx = (x + 0.3) / 1.12;
  const dz = z / 0.92;
  const r = Math.sqrt(dx * dx + dz * dz) / R;
  if (r >= 1) return 0;
  const cone = Math.pow(1 - r, 1.15);
  const rounded = 1 - r * r;
  const h = H * (cone * 0.65 + rounded * 0.35) * (1 - Math.pow(r, 6));
  const wobble = (Math.sin(x * 2.1) * Math.cos(z * 1.7) * 0.06 + Math.sin(x * 5.3 + z * 4.1) * 0.025) * (1 - r);
  return Math.max(0, h + wobble * H);
}

/** Высота поверхности кучи в мировых координатах с учётом текущего масштаба */
export function pileHeightWorld(wx: number, wz: number) {
  const s = anim.pileScale;
  const [px, , pz] = layout.sandPile.position;
  const xs = 0.92 + 0.08 * s;
  return pileProfile((wx - px) / xs, (wz - pz) / xs) * s;
}

function ProceduralPile() {
  const geo = useDisposable(() => {
    const size = R * 2.5;
    const g = new THREE.PlaneGeometry(size, size, 120, 120);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const h = pileProfile(x, z);
      // зерно на поверхности
      const grain = h > 0.02 ? (hash(x, z) - 0.5) * 0.025 : 0;
      pos.setY(i, h > 0 ? h + grain : -0.03);
    }
    g.computeVertexNormals();
    return g;
  });
  return <mesh geometry={geo} material={mats.sand} castShadow receiveShadow />;
}

function GlbPile({ path }: { path: string }) {
  const { scene } = useGLTF(path);
  return <primitive object={scene} />;
}

/** Большая куча песка. Масштаб управляется каналом anim.pileScale. */
export function SandPile() {
  const ref = useRef<THREE.Group>(null);
  const slot = models.sandPile;

  useFrame(() => {
    const g = ref.current;
    if (!g) return;
    const s = anim.pileScale;
    const xs = 0.92 + 0.08 * s;
    g.scale.set(xs * slot.scale, s * slot.scale, xs * slot.scale);
  });

  return (
    <group position={layout.sandPile.position}>
      <group ref={ref} position={slot.position} rotation={slot.rotation}>
        {slot.path ? <GlbPile path={slot.path} /> : <ProceduralPile />}
      </group>
      {/* «юбка» рассыпанного песка вокруг кучи */}
      <mesh rotation-x={-Math.PI / 2} position-y={0.012} receiveShadow material={mats.sand}>
        <circleGeometry args={[R * 1.25, 48]} />
      </mesh>
    </group>
  );
}
