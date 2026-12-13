import { steps } from '../config/content';
import { Container, SectionHead } from './common';

export function Process() {
  return (
    <section data-stack="scale" id="process" className="stack-sec scroll-mt-16 bg-graphite-900 py-20 md:py-28">
      <div data-stack-inner>
      <Container>
        <SectionHead index="04" kicker="Этапы" title={<>Этапы<br />работы</>} lead="Пять простых шагов от звонка до сдачи работ." />
        <ol className="mt-12">
          {steps.map((s, i) => (
            <li key={s.title} className="rv group grid grid-cols-[72px_1fr] items-center gap-5 border-t border-white/12 py-6 last:border-b md:grid-cols-[160px_1fr_1.4fr] md:gap-8">
              <span
                className="font-display text-6xl font-bold leading-none text-transparent transition-colors duration-300 group-hover:text-hazard md:text-8xl"
                style={{ WebkitTextStroke: '2px var(--color-hazard)' }}
                aria-hidden
              >
                {i + 1}
              </span>
              <h3 className="font-display text-2xl font-semibold uppercase text-white md:text-3xl">
                <span className="sr-only">Шаг {i + 1}. </span>
                {s.title}
              </h3>
              <p className="col-start-2 text-graphite-300 md:col-start-auto">{s.text}</p>
            </li>
          ))}
        </ol>
      </Container>
      </div>
      <div className="stack-shade" aria-hidden />
    </section>
  );
}
