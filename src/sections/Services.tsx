import { factory, services, servicesExtra } from '../config/content';
import { Container, Icon, SectionHead } from './common';

export function Services() {
  return (
    <section data-stack="up" id="services" className="stack-sec paper scroll-mt-16 py-20 md:py-28">
      <div data-stack-inner>
      <Container>
        <SectionHead light index="01" kicker="Услуги" title={<>Что мы<br />делаем</>} lead="Основные направления. Точную стоимость считаем под ваш объём." />
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((s) => (
            <article key={s.title} className="rv group relative border border-white/10 bg-white/[0.025] p-6 transition-colors duration-300 hover:border-hazard/50 hover:bg-hazard/[0.06] md:p-7">
              <Icon d={s.icon} className="text-hazard" />
              <h3 className="mt-5 font-display text-xl font-semibold uppercase leading-tight text-white">{s.title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-graphite-300">{s.text}</p>
            </article>
          ))}
          <article className="rv relative overflow-hidden border border-hazard/25 bg-graphite-950 p-6 text-white sm:col-span-2 md:p-9 lg:col-span-3">
            <span className="hazard-stripes absolute inset-y-0 right-0 hidden w-24 opacity-90 md:block" aria-hidden />
            <div className="grid gap-6 md:grid-cols-[auto_1fr_auto] md:items-center md:pr-28">
              <Icon d={factory.icon} className="h-12 w-12 text-hazard" />
              <div>
                <h3 className="font-display text-2xl font-semibold uppercase md:text-3xl">{factory.title}</h3>
                <p className="mt-2 text-graphite-300">{factory.text}</p>
              </div>
              <div>
                <p className="mb-2 font-display text-[11px] uppercase tracking-[0.2em] text-graphite-400">Фракции</p>
                <div className="flex gap-2">
                  {factory.fractions.map((f) => (
                    <span key={f} className="border border-hazard px-3 py-1.5 font-display text-xl text-hazard">{f}</span>
                  ))}
                </div>
              </div>
            </div>
          </article>
        </div>
        <p className="rv mt-8 max-w-3xl text-[17px] leading-relaxed text-graphite-300">{servicesExtra}</p>
      </Container>
      </div>
      <div className="stack-shade" aria-hidden />
    </section>
  );
}
