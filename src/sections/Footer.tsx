import { company, nav } from '../config/content';
import { scrollToId } from '../animation/timeline';
import { Logo } from '../ui/Header';
import { Container } from './common';

export function Footer() {
  return (
    <footer className="border-t-2 border-hazard bg-graphite-950 pb-[calc(2rem+env(safe-area-inset-bottom))] pt-12 text-sm text-graphite-400">
      <Container>
        <div className="grid gap-8 md:grid-cols-[1.2fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-3 text-white">
              <span className="grid h-10 w-10 place-items-center bg-hazard text-graphite-950"><Logo className="w-8" /></span>
              <span className="font-display text-xl font-semibold">{company.name}</span>
            </div>
            <p className="mt-4 max-w-xs">Земляные работы, щебень и отсев с собственной фабрики СДК, перевозки, аренда техники.</p>
          </div>
          <nav aria-label="Разделы" className="grid grid-cols-2 content-start gap-2">
            {nav.map((n) => (
              <a key={n.id} href={`#${n.id}`} onClick={(e) => { e.preventDefault(); scrollToId(n.id); }} className="hover:text-hazard">
                {n.label}
              </a>
            ))}
          </nav>
          <div className="grid content-start gap-1.5">
            <a href={company.phoneHref} className="font-display text-lg text-white hover:text-hazard">{company.phone}</a>
            <a href={company.max} target="_blank" rel="noopener noreferrer" className="hover:text-hazard">Написать в MAX</a>
            <a href={company.mapUrl} target="_blank" rel="noopener noreferrer" className="hover:text-hazard">{company.addressShort}</a>
            <span>{company.hours}</span>
          </div>
        </div>
        <div className="mt-10 flex flex-wrap justify-between gap-3 border-t border-white/10 pt-6">
          <span>© 2026 {company.name}</span>
          <span>
            <a href="#privacy" className="underline underline-offset-4 hover:text-hazard">Политика конфиденциальности</a> ·{' '}
            <a href="#agreement" className="underline underline-offset-4 hover:text-hazard">Согласие на обработку данных</a>
          </span>
        </div>
      </Container>
    </footer>
  );
}
