import type { ReactNode } from 'react';
import { useActivePhase } from '../animation/phaseStore';
import { scrollToId } from '../animation/timeline';
import { company, deliveryContent, digContent, dispatchContent, fleetContent, heroContent } from '../config/content';

function Panel({ index, active, children }: { index: number; active: number; children: ReactNode }) {
  const on = index === active;
  return (
    <section
      aria-hidden={!on}
      inert={!on}
      className={`absolute inset-x-3 bottom-3 max-h-[min(54svh,560px)] overflow-y-auto overscroll-contain transition-[opacity,transform] duration-500 ease-out md:inset-x-auto md:bottom-auto md:left-8 md:top-1/2 md:max-h-[calc(100svh-150px)] md:w-[440px] lg:left-14 ${
        on ? 'pointer-events-auto opacity-100 md:-translate-y-1/2' : 'pointer-events-none translate-y-6 opacity-0 md:-translate-y-[45%]'
      }`}
    >
      {children}
    </section>
  );
}

export function Kicker({ children }: { children: ReactNode }) {
  return (
    <p className="mb-3 flex items-center gap-3 font-display text-xs uppercase tracking-[0.24em] text-hazard">
      <span className="h-px w-8 bg-hazard" aria-hidden />
      {children}
    </p>
  );
}

function Card({ children }: { children: ReactNode }) {
  return <div className="panel corner-cut p-5 md:p-7">{children}</div>;
}

function H2({ children }: { children: ReactNode }) {
  return <h2 className="font-display text-[28px] font-semibold uppercase leading-[1.05] text-white md:text-4xl">{children}</h2>;
}

function MoreLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={() => scrollToId(to)}
      className="group mt-5 inline-flex items-center gap-2 font-display text-sm uppercase tracking-wider text-hazard hover:text-white"
    >
      {children}
      <span aria-hidden className="transition-transform group-hover:translate-x-1">→</span>
    </button>
  );
}

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="mt-5 grid gap-2 sm:grid-cols-2">
      {items.map((it) => (
        <li key={it} className="flex items-start gap-2 text-sm text-white">
          <span className="mt-1.5 block h-2 w-2 shrink-0 rotate-45 bg-signal" aria-hidden />
          {it}
        </li>
      ))}
    </ul>
  );
}

/** Текстовые панели поверх 3D — по одной на фазу (внутри sticky-блока первого экрана) */
export function PhasePanels() {
  const active = useActivePhase();
  return (
    <div className="pointer-events-none absolute inset-0 z-20">
      {/* 1. HERO */}
      <section
        aria-hidden={active !== 0}
        inert={active !== 0}
        className={`absolute inset-x-4 bottom-6 transition-[opacity,transform] duration-500 md:inset-x-auto md:bottom-auto md:left-8 md:top-1/2 md:w-[580px] md:-translate-y-1/2 lg:left-14 ${
          active === 0 ? 'pointer-events-auto opacity-100' : 'pointer-events-none -translate-x-6 opacity-0'
        }`}
      >
        <p className="mb-4 hidden font-display text-[11px] uppercase tracking-[0.26em] text-graphite-300 sm:block md:text-xs">{heroContent.kicker}</p>
        <h1 className="font-display text-[46px] font-bold uppercase leading-[0.95] text-white drop-shadow-[0_2px_18px_rgba(0,0,0,.55)] sm:text-6xl md:text-7xl">
          {heroContent.title[0]}
          <br />
          <span className="text-hazard">{heroContent.title[1]}</span>
        </h1>
        <p className="mt-5 max-w-md text-[15px] leading-relaxed text-graphite-300 drop-shadow-[0_1px_8px_rgba(0,0,0,.7)] md:text-base">{heroContent.lead}</p>
        <dl className="mt-6 grid max-w-md grid-cols-3 border-y border-white/12">
          {heroContent.usp.map((u, i) => (
            <div key={u.label} className={`py-3 ${i ? 'border-l border-white/12 pl-3 md:pl-4' : ''}`}>
              <dt className="sr-only">{u.label}</dt>
              <dd className="font-display text-2xl font-semibold text-white md:text-3xl">{u.value}</dd>
              <dd className="text-[11px] uppercase tracking-wider text-graphite-400 md:text-xs">{u.label}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-7 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => scrollToId('contacts')}
            className="group flex items-center gap-3 bg-hazard px-6 py-4 font-display text-base font-semibold uppercase tracking-wider text-graphite-950 transition-colors hover:bg-[#ffd54a] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-hazard"
          >
            {heroContent.cta}
            <span aria-hidden className="transition-transform group-hover:translate-x-1">→</span>
          </button>
          <button
            type="button"
            onClick={() => scrollToId('services')}
            className="border border-white/40 px-6 py-4 font-display text-base uppercase tracking-wider text-white transition-colors hover:border-hazard hover:text-hazard"
          >
            {heroContent.ctaSecondary}
          </button>
        </div>
      </section>

      {/* 2. ЗЕМЛЯНЫЕ РАБОТЫ */}
      <Panel index={1} active={active}>
        <Card>
          <Kicker>{digContent.kicker}</Kicker>
          <H2>{digContent.title}</H2>
          <p className="mt-4 text-[15px] leading-relaxed text-graphite-300">{digContent.text}</p>
          <Bullets items={digContent.items} />
          <MoreLink to="services">Все услуги</MoreLink>
        </Card>
      </Panel>

      {/* 3. ТЕХНИКА */}
      <Panel index={2} active={active}>
        <Card>
          <Kicker>{fleetContent.kicker}</Kicker>
          <H2>{fleetContent.title}</H2>
          <p className="mt-4 text-[15px] leading-relaxed text-graphite-300">{fleetContent.text}</p>
          <ul className="mt-5 divide-y divide-white/10 border-y border-white/10">
            {fleetContent.fleet.map((f) => (
              <li key={f.name} className="flex items-center justify-between gap-4 py-3">
                <div>
                  <p className="font-display text-base uppercase tracking-wide text-white">{f.name}</p>
                  <p className="text-xs text-graphite-400">{f.spec}</p>
                </div>
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" aria-hidden />
              </li>
            ))}
          </ul>
          <MoreLink to="fleet">Весь парк техники</MoreLink>
        </Card>
      </Panel>

      {/* 4. ЩЕБЕНЬ И МАТЕРИАЛЫ */}
      <Panel index={3} active={active}>
        <Card>
          <Kicker>{deliveryContent.kicker}</Kicker>
          <H2>{deliveryContent.title}</H2>
          <p className="mt-4 text-[15px] leading-relaxed text-graphite-300">{deliveryContent.text}</p>
          <p className="mt-5 font-display text-[11px] uppercase tracking-[0.2em] text-graphite-400">Фракции щебня</p>
          <div className="mt-2 flex gap-2">
            {deliveryContent.fractions.map((f) => (
              <span key={f} className="border border-hazard px-3 py-1.5 font-display text-lg text-hazard">
                {f}
              </span>
            ))}
          </div>
          <Bullets items={deliveryContent.materials} />
          <p className="mt-4 text-xs text-graphite-400">{deliveryContent.note}</p>
        </Card>
      </Panel>

      {/* 5. ПЕРЕВОЗКИ + ПРИЗЫВ */}
      <Panel index={4} active={active}>
        <Card>
          <Kicker>{dispatchContent.kicker}</Kicker>
          <H2>{dispatchContent.title}</H2>
          <p className="mt-4 text-[15px] leading-relaxed text-graphite-300">{dispatchContent.text}</p>
          <div className="mt-6 grid gap-3">
            <button
              type="button"
              onClick={() => scrollToId('contacts')}
              className="bg-hazard px-6 py-4 font-display text-base font-semibold uppercase tracking-wider text-graphite-950 transition-colors hover:bg-[#ffd54a]"
            >
              Получить расчёт
            </button>
            <div className="grid grid-cols-2 gap-3">
              <a href={company.phoneHref} className="border border-white/30 px-4 py-3 text-center font-display text-sm uppercase tracking-wider text-white hover:border-hazard hover:text-hazard">
                Позвонить
              </a>
              <a href={company.max} target="_blank" rel="noopener noreferrer" className="border border-white/30 px-4 py-3 text-center font-display text-sm uppercase tracking-wider text-white hover:border-hazard hover:text-hazard">
                Написать в MAX
              </a>
            </div>
          </div>
          <p className="mt-5 font-display text-xl tracking-wide text-white">{company.phone}</p>
          <p className="text-sm text-graphite-400">{company.hours}</p>
        </Card>
      </Panel>

      {/* подсказка скролла */}
      <div
        aria-hidden
        className={`absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 font-display text-[11px] uppercase tracking-[0.3em] text-graphite-300 transition-opacity duration-500 md:flex ${
          active === 0 ? 'opacity-100' : 'opacity-0'
        }`}
      >
        Листайте
        <span className="block h-10 w-px animate-pulse bg-gradient-to-b from-hazard to-transparent" />
      </div>
    </div>
  );
}
