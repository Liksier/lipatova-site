import { rent } from '../config/content';
import { scrollToId } from '../animation/timeline';
import { Container, SectionHead } from './common';

export function Rent() {
  return (
    <section data-stack="right" id="rent" className="stack-sec paper scroll-mt-16 py-20 md:py-28">
      <div data-stack-inner>
      <Container>
        <SectionHead light index="03" kicker="Аренда" title={<>Техника<br />в аренду</>} lead="Сдаём технику и грузовой транспорт в аренду. Стоимость зависит от машины и срока — назовём по запросу." />
        <div className="mt-12 border-b border-white/12">
          {rent.map((r) => (
            <div key={r.title} className="rv grid gap-3 border-t border-white/12 py-6 md:grid-cols-[1.1fr_1.6fr_auto] md:items-center md:gap-8">
              <h3 className="font-display text-xl font-semibold uppercase leading-tight text-white md:text-2xl">{r.title}</h3>
              <p className="text-[15px] text-graphite-300">{r.text}</p>
              <button
                type="button"
                onClick={() => scrollToId('contacts')}
                className="justify-self-start border border-hazard/60 px-5 py-3 font-display text-sm uppercase tracking-wider text-hazard transition-colors hover:bg-hazard hover:text-graphite-950"
              >
                Узнать цену
              </button>
            </div>
          ))}
        </div>
      </Container>
      </div>
      <div className="stack-shade" aria-hidden />
    </section>
  );
}
