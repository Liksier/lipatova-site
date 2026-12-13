import { company } from '../config/content';
import { LeadForm } from '../ui/LeadForm';
import { Container, SectionHead } from './common';

export function Contacts() {
  const rows = [
    { dt: 'Телефон', dd: <a href={company.phoneHref} className="hover:text-hazard">{company.phone}</a> },
    { dt: 'MAX', dd: <a href={company.max} target="_blank" rel="noopener noreferrer" className="hover:text-hazard">Написать в MAX →</a> },
    { dt: 'Адрес', dd: <a href={company.mapUrl} target="_blank" rel="noopener noreferrer" className="hover:text-hazard">{company.address}</a> },
    { dt: 'Часы работы', dd: company.hours },
  ];
  return (
    <section id="contacts" className="scroll-mt-16 bg-graphite-950 py-20 md:py-28">
      <Container>
        <SectionHead index="06" kicker="Контакты" title={<>Получить<br /><span className="text-hazard">расчёт</span></>} lead="Опишите задачу и объём. Свяжемся с вами и назовём стоимость." />
        <div className="mt-12 grid gap-10 lg:grid-cols-[1fr_1.15fr] lg:gap-16">
          <dl className="rv grid gap-px self-start border border-white/10 bg-white/10">
            {rows.map((r) => (
              <div key={r.dt} className="bg-graphite-950 p-5 md:p-6">
                <dt className="font-display text-[11px] uppercase tracking-[0.2em] text-graphite-400">{r.dt}</dt>
                <dd className="mt-1.5 font-display text-xl text-white md:text-2xl">{r.dd}</dd>
              </div>
            ))}
          </dl>
          <div className="rv panel corner-cut relative p-5 md:p-8">
            <LeadForm />
          </div>
        </div>
      </Container>
    </section>
  );
}
