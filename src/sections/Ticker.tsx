import { ticker } from '../config/content';

export function Ticker() {
  const row = [...ticker, ...ticker];
  return (
    <div className="overflow-hidden whitespace-nowrap border-y border-hazard/20 bg-graphite-950 text-hazard" aria-hidden>
      <div className="ticker-track inline-block py-3.5 font-display text-base font-semibold uppercase tracking-wider">
        {row.map((t, i) => (
          <span key={i} className="mx-6 inline-flex items-center gap-6">
            {t}
            <span className="inline-block h-2 w-2 rotate-45 bg-hazard/50" />
          </span>
        ))}
      </div>
    </div>
  );
}
