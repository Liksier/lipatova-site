import { company } from '../config/content';
import { scrollToId } from '../animation/timeline';
import { Container } from './common';

export function CtaBand() {
  return (
    <section className="relative overflow-hidden border-y border-hazard/20 bg-graphite-950 py-16 md:py-24">
      <span className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_80%_at_15%_50%,rgba(255,194,14,.12),transparent_70%)]" aria-hidden />
      <span className="hazard-stripes absolute inset-x-0 top-0 h-1.5 opacity-80" aria-hidden />
      <Container className="flex flex-wrap items-center justify-between gap-6">
        <h2 className="rv relative max-w-[18ch] font-display text-4xl font-bold uppercase leading-[0.95] text-white md:text-6xl">Нужна техника <span className="text-hazard">или материал?</span></h2>
        <div className="rv relative flex flex-wrap gap-3">
          <button type="button" onClick={() => scrollToId('contacts')} className="bg-hazard px-7 py-4 font-display text-base font-semibold uppercase tracking-wider text-graphite-950 transition-colors hover:bg-[#ffd54a]">
            Получить расчёт
          </button>
          <a href={company.phoneHref} className="border border-white/20 px-7 py-4 font-display text-base uppercase tracking-wider text-white transition-colors hover:border-hazard hover:text-hazard">
            {company.phone}
          </a>
        </div>
      </Container>
    </section>
  );
}
