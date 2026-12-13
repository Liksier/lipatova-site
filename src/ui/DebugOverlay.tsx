import { useEffect, useRef, useState } from 'react';
import { debugBridge } from '../lib/debug';
import { phaseStore } from '../animation/phaseStore';

const f = (n: number) => n.toFixed(2);

/** Оверлей координат камеры для настройки ракурсов (?debug=true) */
export function DebugOverlay() {
  const pre = useRef<HTMLPreElement>(null);
  const [free, setFree] = useState(debugBridge.freeCamera);
  const time = useRef(0);

  useEffect(() => phaseStore.onProgress((_, t) => (time.current = t)), []);

  useEffect(() => {
    let raf = 0;
    let last = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (now - last < 100 || !pre.current) return;
      last = now;
      const c = debugBridge.camera;
      const t = debugBridge.target;
      if (!c || !t) return;
      pre.current.textContent =
        `time     ${f(time.current)} / phase ${phaseStore.get() + 1}\n` +
        `position [${f(c.position.x)}, ${f(c.position.y)}, ${f(c.position.z)}]\n` +
        `target   [${f(t.x)}, ${f(t.y)}, ${f(t.z)}]\n` +
        `fov      ${f(c.fov)}`;
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const copy = () => {
    const c = debugBridge.camera;
    const t = debugBridge.target;
    if (!c || !t) return;
    const snippet = `camera: { position: [${f(c.position.x)}, ${f(c.position.y)}, ${f(c.position.z)}], target: [${f(t.x)}, ${f(t.y)}, ${f(t.z)}], fov: ${Math.round(c.fov)} },`;
    navigator.clipboard?.writeText(snippet).catch(() => undefined);
    console.log(snippet);
  };

  return (
    <div className="pointer-events-auto fixed bottom-3 right-3 z-50 w-[300px] border border-hazard/60 bg-graphite-950/90 p-3 font-mono text-[11px] text-graphite-300">
      <div className="mb-2 flex items-center justify-between font-display uppercase tracking-widest text-hazard">
        debug
        <label className="flex cursor-pointer items-center gap-1.5 normal-case tracking-normal text-white">
          <input
            type="checkbox"
            checked={free}
            onChange={(e) => {
              debugBridge.freeCamera = e.target.checked;
              setFree(e.target.checked);
            }}
          />
          свободная камера
        </label>
      </div>
      <pre ref={pre} className="whitespace-pre leading-relaxed text-white" />
      <button type="button" onClick={copy} className="mt-2 w-full bg-hazard py-1.5 font-display uppercase tracking-wider text-graphite-950">
        Копировать ракурс для sceneConfig
      </button>
      <p className="mt-2 leading-snug">Вращайте сцену мышью; ракурс логируется в консоль при отпускании.</p>
    </div>
  );
}
