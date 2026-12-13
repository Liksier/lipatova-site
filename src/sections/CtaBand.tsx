import { company } from '../config/content';
import { scrollToId } from '../animation/timeline';
import { Container } from './common';

export function CtaBand() {
  return (
    <section className="relative overflow-hidden bg-hazard py-14 text-graphite-950 md:py-20">
      <Container className="flex flex-wrap items-center justify-between gap-6">
        <h2 className="rv max-w-[18ch] font-display text-4xl font-bold uppercase leading-[0.95] md:text-6xl">Нужна техника или материал?</h2>
        <div className="rv flex flex-wrap gap-3">
          <button type="button" onClick={() => scrollToId('contacts')} className="bg-graphite-950 px-7 py-4 font-display text-base uppercase tracking-wider text-white transition-colors hover:bg-white hover:text-graphite-950">
            Получить расчёт
          </button>
          <a href={company.phoneHref} className="border-2 border-graphite-950 px-7 py-4 font-display text-base uppercase tracking-wider transition-colors hover:bg-graphite-950 hover:text-white">
            {company.phone}
          </a>
        </div>
      </Container>
    </section>
  );
}
