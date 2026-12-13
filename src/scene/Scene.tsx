import { Canvas } from '@react-three/fiber';
import { AdaptiveDpr, Preload } from '@react-three/drei';
import { Suspense, useEffect } from 'react';
import * as THREE from 'three';
import { camera as camCfg, lighting, render } from '../config/sceneConfig';
import { anim } from '../animation/animState';
import { DEBUG } from '../lib/debug';
import { CameraRig } from './CameraRig';
import { DebugTools } from './DebugTools';
import { SiteEnvironment } from './SiteEnvironment';
import { ExcavatorRig } from './models/ExcavatorRig';
import { KamazRig } from './models/KamazRig';
import { SandParticles } from './fx/SandParticles';
import { disposeMaterials } from './materials';
import { AssembleIntro, ASSEMBLE_GROUP } from './fx/AssembleIntro';

// сборку показываем только при заходе на самый верх страницы
const INTRO = typeof window !== 'undefined' && window.scrollY < 40 && !location.hash && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function Scene({ mobile, active = true }: { mobile: boolean; active?: boolean }) {
  // Общие материалы/текстуры живут всё время работы страницы; при полном
  // размонтировании (HMR, роутинг) — освобождаем.
  useEffect(() => () => disposeMaterials(), []);

  return (
    <Canvas
      // когда первый экран прокручен — не рендерим 3D вовсе (экономия GPU и батареи)
      frameloop={active ? 'always' : 'never'}
      shadows={{ type: THREE.PCFShadowMap }}
      dpr={mobile ? render.dpr.mobile : render.dpr.desktop}
      gl={{ antialias: !mobile, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: lighting.exposure }}
      camera={{ position: [anim.camPosX, anim.camPosY, anim.camPosZ], fov: anim.camFov, near: camCfg.near, far: camCfg.far }}
      // в обычном режиме канвас не ловит события — тач-скролл идёт нативно, без лагов
      style={{ pointerEvents: DEBUG ? 'auto' : 'none', touchAction: DEBUG ? 'none' : 'auto' }}
    >
      <Suspense fallback={null}>
        <SiteEnvironment mobile={mobile} />
        <group name={ASSEMBLE_GROUP}>
          <ExcavatorRig />
          <KamazRig />
        </group>
        <SandParticles />
        <AssembleIntro enabled={INTRO && !DEBUG} count={mobile ? 14000 : 32000} />
        <Preload all />
      </Suspense>
      <CameraRig />
      <AdaptiveDpr pixelated={false} />
      {DEBUG && <DebugTools />}
    </Canvas>
  );
}
