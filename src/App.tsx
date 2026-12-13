import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { scroll } from './config/sceneConfig';
import { attachScroll } from './animation/timeline';
import { attachStackedSections } from './animation/stackSections';
import { resetAnimState } from './animation/animState';
import { DEBUG } from './lib/debug';
import { useIsMobile } from './lib/useIsMobile';
import { useReveal } from './lib/useReveal';
import { Scene } from './scene/Scene';
import { Header } from './ui/Header';
import { PhaseHud } from './ui/PhaseHud';
import { PhasePanels } from './ui/PhasePanels';
import { DebugOverlay } from './ui/DebugOverlay';
import { Ticker } from './sections/Ticker';
import { Services } from './sections/Services';
import { Fleet } from './sections/Fleet';
import { Rent } from './sections/Rent';
import { CtaBand } from './sections/CtaBand';
import { Process } from './sections/Process';
import { Schedule } from './sections/Schedule';
import { Contacts } from './sections/Contacts';
import { Legal } from './sections/Legal';
import { Footer } from './sections/Footer';

export function App() {
  const track = useRef<HTMLElement>(null);
  const mobile = useIsMobile();
  const [heroVisible, setHeroVisible] = useState(true);
  useReveal();

  useLayoutEffect(() => {
    if (!track.current) return;
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    const detach = attachScroll(track.current);
    return () => {
      detach();
      resetAnimState();
    };
  }, []);

  // наложение блоков «услуги → парк → аренда → этапы»
  useLayoutEffect(() => attachStackedSections(), []);

  // 3D рендерится, только пока первый экран виден
  useEffect(() => {
    const el = track.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(([e]) => setHeroVisible(e.isIntersecting), { rootMargin: '100px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // прямой заход по ссылке вида /#contacts
  useEffect(() => {
    const id = location.hash.slice(1);
    if (!id) return;
    const t = window.setTimeout(() => document.getElementById(id)?.scrollIntoView(), 300);
    return () => window.clearTimeout(t);
  }, []);

  return (
    <>
      <Header />
      <main>
        {/* ПЕРВЫЙ ЭКРАН: скролл-трек 500vh, внутри — «прилипший» экран с 3D и панелями фаз */}
        <section ref={track} id="top" aria-label="Первый экран" style={{ height: scroll.trackHeight }} className="relative bg-graphite-900">
          <div className="sticky top-0 h-[100svh] w-full overflow-hidden">
            <Scene mobile={mobile} active={heroVisible} />
            {/* виньетка для читаемости текста поверх 3D */}
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_70%_45%,transparent_35%,rgba(14,15,17,.75)_100%)]" />
            <div className="pointer-events-none absolute inset-y-0 left-0 hidden w-[55%] bg-gradient-to-r from-graphite-950/80 via-graphite-950/30 to-transparent md:block" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[50%] bg-gradient-to-t from-graphite-950/85 to-transparent md:hidden" />
            <PhaseHud />
            <PhasePanels />
          </div>
        </section>

        <Ticker />
        <Services />
        <Fleet />
        <Rent />
        <Process />
        <CtaBand />
        <Schedule />
        <Contacts />
        <Legal />
      </main>
      <Footer />
      {DEBUG && <DebugOverlay />}
    </>
  );
}
