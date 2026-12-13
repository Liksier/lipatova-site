import { useEffect, useState } from 'react';
import { company, nav } from '../config/content';
import { goToPhase, scrollToId } from '../animation/timeline';

export function Logo({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 46 26" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d="M1 24.5h44" />
      <rect x="3" y="19" width="17" height="5.5" rx="2.7" />
      <path d="M5 19v-3h12v3M12 16v-6h5v6M12 14l8-8 8 9M28 15l-4 5M28 15l4 3-2 5-5-2" />
      <circle cx="40" cy="8" r="2" />
      <path d="M40 10v8M40 13l-3 3M40 13l3 2M40 18l-2 6.5M40 18l2 6.5" />
    </svg>
  );
}

export function Header() {
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const on = () => setSolid(window.scrollY > 40);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const go = (id: string) => {
    setOpen(false);
    scrollToId(id);
  };

  return (
    <header
      className={`pointer-events-auto fixed inset-x-0 top-0 z-40 transition-colors duration-300 ${
        solid || open ? 'border-b border-white/10 bg-graphite-950/90 backdrop-blur-md' : 'bg-transparent'
      }`}
    >
      <div className="flex items-center justify-between gap-4 px-4 py-3 md:px-8 lg:py-4">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setOpen(false);
            goToPhase(0);
          }}
          className="flex items-center gap-3"
          aria-label={`${company.name} — в начало`}
        >
          <span className="grid h-9 w-9 shrink-0 place-items-center bg-hazard text-graphite-950 sm:h-10 sm:w-10">
            <Logo className="w-8" />
          </span>
          <span className="leading-none">
            <span className="block whitespace-nowrap font-display text-lg font-semibold tracking-wide text-white sm:text-xl">{company.name}</span>
            <span className="hidden text-[10px] uppercase tracking-[0.2em] text-graphite-300 sm:block">{company.tagline}</span>
          </span>
        </a>

        <nav aria-label="Основное меню" className="hidden items-center gap-6 lg:flex">
          {nav.map((n) => (
            <a
              key={n.id}
              href={`#${n.id}`}
              onClick={(e) => {
                e.preventDefault();
                go(n.id);
              }}
              className="font-display text-sm uppercase tracking-wider text-graphite-300 transition-colors hover:text-hazard"
            >
              {n.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <a href={company.phoneHref} className="hidden font-display text-lg tracking-wide text-white transition-colors hover:text-hazard xl:block">
            {company.phone}
          </a>
          <a
            href={company.phoneHref}
            className="bg-hazard px-4 py-2.5 font-display text-sm font-semibold uppercase tracking-wider text-graphite-950 transition-colors hover:bg-[#ffd54a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hazard md:px-5"
          >
            Позвонить
          </a>
          <button
            type="button"
            className="grid h-10 w-10 place-items-center border border-white/25 text-white lg:hidden"
            aria-label={open ? 'Закрыть меню' : 'Открыть меню'}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((v) => !v)}
          >
            <span className="relative block h-3 w-5" aria-hidden>
              <span className={`absolute left-0 h-0.5 w-5 bg-current transition-all ${open ? 'top-1.5 rotate-45' : 'top-0'}`} />
              <span className={`absolute left-0 top-1.5 h-0.5 w-5 bg-current transition-opacity ${open ? 'opacity-0' : ''}`} />
              <span className={`absolute left-0 h-0.5 w-5 bg-current transition-all ${open ? 'top-1.5 -rotate-45' : 'top-3'}`} />
            </span>
          </button>
        </div>
      </div>

      {open && (
        <nav id="mobile-menu" aria-label="Основное меню" className="border-t border-white/10 px-4 pb-5 lg:hidden">
          <ul className="divide-y divide-white/10">
            {nav.map((n) => (
              <li key={n.id}>
                <a
                  href={`#${n.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    go(n.id);
                  }}
                  className="flex items-center justify-between py-3.5 font-display text-lg uppercase tracking-wider text-white"
                >
                  {n.label}
                  <span className="text-hazard" aria-hidden>→</span>
                </a>
              </li>
            ))}
          </ul>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <a href={company.phoneHref} className="bg-hazard py-3 text-center font-display text-sm font-semibold uppercase tracking-wider text-graphite-950">
              {company.phone}
            </a>
            <a href={company.max} target="_blank" rel="noopener noreferrer" className="border border-white/30 py-3 text-center font-display text-sm uppercase tracking-wider text-white">
              Написать в MAX
            </a>
          </div>
        </nav>
      )}
    </header>
  );
}
