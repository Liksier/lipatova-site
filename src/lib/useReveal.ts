import { useEffect } from 'react';

/** Добавляет .in элементам .rv при попадании в экран (один IntersectionObserver на страницу). */
export function useReveal() {
  useEffect(() => {
    const items = document.querySelectorAll<HTMLElement>('.rv:not(.in)');
    if (!('IntersectionObserver' in window)) {
      items.forEach((e) => e.classList.add('in'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((x) => {
          if (x.isIntersecting) {
            x.target.classList.add('in');
            io.unobserve(x.target);
          }
        }),
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
    );
    items.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, []);
}
