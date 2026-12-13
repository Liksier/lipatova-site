import type { ReactNode } from 'react';

export function Icon({ d, className = '' }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 34 34" fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={`h-9 w-9 stroke-current ${className}`} aria-hidden>
      <path d={d} />
    </svg>
  );
}

export function SectionHead({ index, kicker, title, lead }: { index: string; kicker: string; title: ReactNode; lead?: ReactNode; light?: boolean }) {
  return (
    <div className="rv grid gap-6 md:grid-cols-[1fr_minmax(0,460px)] md:items-end">
      <div>
        <p className={`mb-4 flex items-center gap-3 font-display text-xs uppercase tracking-[0.24em] text-hazard`}>
          <span className={`font-semibold text-white`}>{index}</span>
          <span className={`h-px w-8 bg-hazard`} aria-hidden />
          {kicker}
        </p>
        <h2 className="font-display text-white text-[40px] font-bold uppercase leading-[0.95] md:text-6xl">{title}</h2>
      </div>
      {lead && <p className={`text-base leading-relaxed md:text-[17px] text-graphite-300`}>{lead}</p>}
    </div>
  );
}

export function Container({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-[1280px] px-4 md:px-8 ${className}`}>{children}</div>;
}
