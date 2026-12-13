import { OrbitControls, Stats } from '@react-three/drei';
import { useEffect, useRef } from 'react';
import type { ComponentRef } from 'react';

type OrbitControlsImpl = ComponentRef<typeof OrbitControls>;
import { debugBridge } from '../lib/debug';
import { anim } from '../animation/animState';

const f = (n: number) => Number(n.toFixed(2));

export function DebugTools() {
  const controls = useRef<OrbitControlsImpl>(null);

  useEffect(() => {
    // при включении «свободной камеры» — стартуем с текущего ракурса
    const id = window.setInterval(() => {
      const c = controls.current;
      if (!c) return;
      c.enabled = debugBridge.freeCamera;
      if (!debugBridge.freeCamera) c.target.set(anim.camTgtX, anim.camTgtY, anim.camTgtZ);
      else debugBridge.target = c.target;
    }, 100);
    return () => window.clearInterval(id);
  }, []);

  return (
    <>
      <OrbitControls
        ref={controls}
        makeDefault
        target={[anim.camTgtX, anim.camTgtY, anim.camTgtZ]}
        onEnd={() => {
          const c = controls.current;
          if (!c) return;
          const cam = c.object as import('three').PerspectiveCamera;
          // eslint-disable-next-line no-console
          console.log(
            '[camera]',
            JSON.stringify({ position: cam.position.toArray().map(f), target: c.target.toArray().map(f), fov: f(cam.fov) }),
          );
        }}
      />
      <Stats />
    </>
  );
}
