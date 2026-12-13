import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * Наложение блоков друг на друга при прокрутке.
 *
 * Разметка: <section data-stack="up|right|scale"> … <div data-stack-inner> … </div> <div class="stack-shade"/> </section>
 * Значение data-stack — как блок ВЪЕЗЖАЕТ поверх предыдущего:
 *   up    — выезжает снизу;
 *   right — выезжает справа (шторкой);
 *   scale — вырастает из «карточки» со скруглёнными углами.
 * Предыдущий блок в это время закреплён (pin), слегка уменьшается и темнеет.
 */
export function attachStackedSections(root: ParentNode = document) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};

  const secs = Array.from(root.querySelectorAll<HTMLElement>('[data-stack]'));
  const ctx = gsap.context(() => {
    secs.forEach((sec, i) => {
      sec.style.zIndex = String(10 + i);
      const next = secs[i + 1];
      if (!next) return;

      const inner = sec.querySelector<HTMLElement>('[data-stack-inner]');
      const shade = sec.querySelector<HTMLElement>('.stack-shade');

      // 1) держим текущий блок, пока следующий наезжает на него
      ScrollTrigger.create({
        trigger: sec,
        // короткий блок держим за верх, длинный — когда долистали до его низа
        start: () => (sec.offsetHeight <= window.innerHeight ? 'top top' : 'bottom bottom'),
        endTrigger: next,
        end: 'top top',
        pin: true,
        pinSpacing: false,
        invalidateOnRefresh: true,
      });

      // 2) уходящий блок: чуть уменьшается и темнеет
      const out = gsap.timeline({
        scrollTrigger: { trigger: next, start: 'top bottom', end: 'top top', scrub: true, invalidateOnRefresh: true },
      });
      if (inner) out.fromTo(inner, { scale: 1, yPercent: 0 }, { scale: 0.92, yPercent: -3, ease: 'none', transformOrigin: '50% 100%' }, 0);
      if (shade) out.fromTo(shade, { opacity: 0 }, { opacity: 0.7, ease: 'none' }, 0);

      // 3) въезжающий блок
      const mode = next.dataset.stack;
      const nextInner = next.querySelector<HTMLElement>('[data-stack-inner]');
      const st = { trigger: next, start: 'top bottom', end: 'top 15%', scrub: true, invalidateOnRefresh: true };
      if (mode === 'right') {
        gsap.fromTo(next, { clipPath: 'polygon(100% 0%, 100% 0%, 100% 100%, 100% 100%)' }, { clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)', ease: 'power1.out', scrollTrigger: st });
        if (nextInner) gsap.fromTo(nextInner, { xPercent: 18 }, { xPercent: 0, ease: 'power2.out', scrollTrigger: st });
      } else if (mode === 'scale') {
        gsap.fromTo(
          next,
          { clipPath: 'inset(0% 6% 0% 6% round 28px)' },
          { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none', scrollTrigger: st },
        );
        if (nextInner) gsap.fromTo(nextInner, { scale: 0.94 }, { scale: 1, ease: 'none', transformOrigin: '50% 0%', scrollTrigger: st });
      } else if (nextInner) {
        gsap.fromTo(nextInner, { y: 90 }, { y: 0, ease: 'none', scrollTrigger: st });
      }
    });
  });

  // шрифты и ленивые блоки меняют высоты — пересчитываем точки
  const refresh = () => ScrollTrigger.refresh();
  document.fonts?.ready.then(refresh);
  window.addEventListener('load', refresh);

  return () => {
    window.removeEventListener('load', refresh);
    ctx.revert();
  };
}
