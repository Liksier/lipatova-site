import { fleet } from '../config/content';
import { Container, Icon, SectionHead } from './common';

export function Fleet() {
  return (
    <section data-stack="up" id="fleet" className="stack-sec scroll-mt-16 bg-graphite-900 py-20 md:py-28">
      <div data-stack-inner>
      <Container>
        <SectionHead index="02" kicker="Техника" title={<>Парк<br /><span className="text-hazard">LiuGong</span> и JCB</>} lead="Работаем с проверенной и надёжной техникой LiuGong. В парке также JCB, тралы, краны и манипулятор." />
        <div className="mt-12 grid gap-px border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-4">
          {fleet.map((f, i) => (
            <article key={f.title} className="rv group relative bg-graphite-900 p-6 transition-colors duration-300 hover:bg-graphite-800">
              <span className="absolute right-5 top-5 font-display text-xs text-graphite-600">{String(i + 1).padStart(2, '0')}</span>
              <Icon d={f.icon} className="text-hazard" />
              <h3 className="mt-5 font-display text-lg font-semibold uppercase leading-tight text-white">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-graphite-400">{f.text}</p>
              <span className="absolute inset-x-0 bottom-0 h-0.5 origin-left scale-x-0 bg-hazard transition-transform duration-300 group-hover:scale-x-100" aria-hidden />
            </article>
          ))}
        </div>
      </Container>
      </div>
      <div className="stack-shade" aria-hidden />
    </section>
  );
}
