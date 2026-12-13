import { useEffect, useRef } from 'react';
import { phases } from '../config/sceneConfig';
import { goToPhase } from '../animation/timeline';
import { phaseStore, useActivePhase } from '../animation/phaseStore';

/** Навигация по фазам: справа на десктопе, сверху-полосой на мобильных. */
export function PhaseHud() {
  const active = useActivePhase();
  const barV = useRef<HTMLDivElement>(null);
  const barH = useRef<HTMLDivElement>(null);

  useEffect(
    () =>
      phaseStore.onProgress((p) => {
        if (barV.current) barV.current.style.transform = `scaleY(${p})`;
        if (barH.current) barH.current.style.transform = `scaleX(${p})`;
      }),
    [],
  );

  return (
    <>
      {/* desktop */}
      <nav aria-label="Этапы" className="pointer-events-auto absolute right-6 top-1/2 z-30 hidden -translate-y-1/2 md:block">
        <div className="relative flex flex-col gap-5 pr-1">
          <div className="absolute right-[7px] top-2 bottom-2 w-px bg-white/15" aria-hidden>
            <div ref={barV} className="h-full w-full origin-top bg-hazard" style={{ transform: 'scaleY(0)' }} />
          </div>
          {phases.map((p, i) => (
            <button
              key={p.id}
              type="button"
              onClick={(e) => goToPhase(i, e.shiftKey ? 'instant' : undefined)}
              aria-current={active === i ? 'step' : undefined}
              className="group flex items-center justify-end gap-3 text-right focus-visible:outline-none"
            >
              <span
                className={`font-display text-xs uppercase tracking-[0.18em] transition-all duration-300 ${
                  active === i ? 'text-white opacity-100' : 'text-graphite-300 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'
                }`}
              >
                <span className="mr-2 text-hazard">{String(i + 1).padStart(2, '0')}</span>
                {p.label}
              </span>
              <span
                className={`relative z-10 block h-[15px] w-[15px] rotate-45 border transition-all duration-300 ${
                  active === i ? 'scale-110 border-hazard bg-hazard' : 'border-white/40 bg-graphite-900 group-hover:border-hazard'
                }`}
              />
            </button>
          ))}
        </div>
      </nav>

      {/* mobile */}
      <nav aria-label="Этапы" className="pointer-events-auto absolute inset-x-0 top-[64px] z-30 px-4 md:hidden">
        <div className="flex gap-1.5">
          {phases.map((p, i) => (
            <button
              key={p.id}
              type="button"
              onClick={() => goToPhase(i)}
              aria-label={`${i + 1}. ${p.label}`}
              aria-current={active === i ? 'step' : undefined}
              className="flex h-7 flex-1 items-center"
            >
              <span className={`block h-[3px] w-full transition-colors duration-300 ${i <= active ? 'bg-hazard' : 'bg-white/20'}`} />
            </button>
          ))}
        </div>
        <div className="mt-0.5 font-display text-[11px] uppercase tracking-[0.2em] text-graphite-300">
          <span className="text-hazard">{String(active + 1).padStart(2, '0')}</span> / {phases[active].label}
        </div>
        <div className="sr-only" ref={barH} />
      </nav>
    </>
  );
}
