import { Environment, Lightformer } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { layout, lighting } from '../config/sceneConfig';
import { mats } from './materials';
import { SandPile } from './SandPile';
import { useDisposable } from './useDisposable';

function Sun({ shadowSize }: { shadowSize: number }) {
  const ref = useRef<THREE.DirectionalLight>(null);
  const scene = useThree((s) => s.scene);
  useLayoutEffect(() => {
    const l = ref.current;
    if (!l) return;
    l.target.position.set(4, 0, 2);
    scene.add(l.target);
    return () => {
      scene.remove(l.target);
    };
  }, [scene]);
  return (
    <directionalLight
      ref={ref}
      position={lighting.sun.position}
      intensity={lighting.sun.intensity}
      color={lighting.sun.color}
      castShadow
      shadow-mapSize={[shadowSize, shadowSize]}
      shadow-bias={-0.0004}
      shadow-normalBias={0.03}
      shadow-radius={4}
      shadow-camera-left={-22}
      shadow-camera-right={26}
      shadow-camera-top={20}
      shadow-camera-bottom={-16}
      shadow-camera-near={1}
      shadow-camera-far={70}
    />
  );
}

function Ground() {
  return (
    <mesh rotation-x={-Math.PI / 2} receiveShadow material={mats.ground}>
      <planeGeometry args={[220, 220]} />
    </mesh>
  );
}

/** Утрамбованная щебёночная площадка под технику + разметка проезда */
function WorkPad() {
  const k = layout.kamaz;
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[2, 0.006, 1.5]} receiveShadow>
        <circleGeometry args={[13, 64]} />
        <meshStandardMaterial color="#6e6458" roughness={1} map={mats.ground.map} />
      </mesh>
      {/* полосы проезда самосвала */}
      {[-1.6, 1.6].map((dz) => (
        <mesh key={dz} rotation-x={-Math.PI / 2} position={[18, 0.014, k.z + dz]} material={mats.paint}>
          <planeGeometry args={[36, 0.14]} />
        </mesh>
      ))}
      {/* стоп-линия / зона погрузки */}
      <mesh rotation-x={-Math.PI / 2} position={[k.startX - 3.6, 0.014, k.z]} material={mats.paint}>
        <planeGeometry args={[0.22, 3.2]} />
      </mesh>
      {/* штриховка «зона работы экскаватора» */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.013, 0]} material={mats.paint}>
        <ringGeometry args={[4.35, 4.5, 64, 1, -0.4, Math.PI * 1.25]} />
      </mesh>
    </group>
  );
}

function Cone({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position-y={0.04} material={mats.graphite} castShadow receiveShadow>
        <boxGeometry args={[0.42, 0.08, 0.42]} />
      </mesh>
      <mesh position-y={0.4} material={mats.cone} castShadow>
        <coneGeometry args={[0.16, 0.72, 16]} />
      </mesh>
      <mesh position-y={0.46} material={mats.white}>
        <cylinderGeometry args={[0.095, 0.12, 0.12, 16, 1, true]} />
      </mesh>
    </group>
  );
}

function Barrier({ position, rotationY = 0 }: { position: [number, number, number]; rotationY?: number }) {
  return (
    <group position={position} rotation-y={rotationY}>
      <mesh position-y={0.75} material={mats.stripes} castShadow>
        <boxGeometry args={[2.4, 0.28, 0.08]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 1.05, 0.42, 0]} material={mats.steel} castShadow>
          <boxGeometry args={[0.08, 0.84, 0.08]} />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={`f${s}`} position={[s * 1.05, 0.03, 0]} material={mats.steel}>
          <boxGeometry args={[0.1, 0.06, 0.6]} />
        </mesh>
      ))}
    </group>
  );
}

/** Отвалы и штабели на заднем плане — для глубины кадра */
function Backdrop() {
  const geo = useDisposable(() => new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2));
  const mounds = useMemo(
    () => [
      { p: [-34, -0.5, -48] as const, s: [20, 4.5, 10] as const, m: mats.ground },
      { p: [-6, -0.5, -58] as const, s: [26, 6, 12] as const, m: mats.ground },
      { p: [26, -0.5, -50] as const, s: [16, 3.5, 9] as const, m: mats.gravel },
      { p: [-46, -0.5, -8] as const, s: [12, 3, 16] as const, m: mats.ground },
      { p: [-17, 0, -16] as const, s: [3.6, 1.7, 3] as const, m: mats.sand },
      { p: [12, 0, -15] as const, s: [3, 1.3, 2.6] as const, m: mats.gravel },
    ],
    [],
  );
  return (
    <group>
      {mounds.map((d, i) => (
        <mesh key={i} geometry={geo} material={d.m} position={d.p} scale={d.s} receiveShadow castShadow={i > 3} />
      ))}
    </group>
  );
}

export function SiteEnvironment({ mobile }: { mobile: boolean }) {
  const k = layout.kamaz;
  return (
    <>
      <color attach="background" args={[lighting.background]} />
      <fog attach="fog" args={[lighting.fog.color, lighting.fog.near, lighting.fog.far]} />
      <hemisphereLight args={[lighting.hemi.sky, lighting.hemi.ground, lighting.hemi.intensity]} />
      <Sun shadowSize={mobile ? lighting.shadowMapSize.mobile : lighting.shadowMapSize.desktop} />
      {/* Процедурное окружение (без сетевых HDRI) — даёт отражения на стекле и металле */}
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={2.2} color="#ffe2b8" position={[-6, 8, 6]} scale={[10, 6, 1]} />
        <Lightformer form="rect" intensity={0.9} color="#9fb3c8" position={[8, 5, -6]} scale={[12, 4, 1]} />
        <Lightformer form="ring" intensity={1.4} color="#ffb070" position={[0, 2, 12]} scale={4} />
        <Lightformer form="rect" intensity={0.4} color="#6b5a46" rotation-x={Math.PI / 2} position={[0, -4, 0]} scale={[30, 30, 1]} />
      </Environment>

      <Ground />
      <WorkPad />
      <Backdrop />

      {/* всё внутри этой группы «собирается» из песчинок на старте */}
      <group name="assemble">
      <SandPile />
      <Cone position={[k.startX - 4.4, 0, k.z + 2.2]} />
      <Cone position={[k.startX - 4.4, 0, k.z - 2.1]} />
      <Cone position={[-3.2, 0, 6.2]} />
      <Cone position={[2.6, 0, 6.4]} />
      <Barrier position={[-11.5, 0, 4.5]} rotationY={1.2} />
      <Barrier position={[-3.5, 0, -6.5]} rotationY={0.1} />
      <Barrier position={[3.2, 0, -6.2]} rotationY={-0.15} />
      </group>
    </>
  );
}
