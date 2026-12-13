import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ScrollToPlugin } from 'gsap/ScrollToPlugin';
import { cameraWaypoints, camera, excavator, phases, scroll, timeline as steps } from '../config/sceneConfig';
import { anim, type AnimState } from './animState';
import { phaseStore } from './phaseStore';
import { DEBUG } from '../lib/debug';

gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);

const LAST = phases.length - 1;

/** Собирает мастер-таймлайн из конфига. Длительность = количество фаз - 1. */
export function buildMasterTimeline(state: AnimState = anim) {
  const tl = gsap.timeline({ paused: true, defaults: { overwrite: false } });

  // --- Камера: ключи фаз + промежуточные точки облёта ---
  const keys = [
    ...phases.map((p, i) => ({ t: i, ...p.camera, ease: p.cameraEase })),
    ...cameraWaypoints,
  ].sort((a, b) => a.t - b.t);

  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1];
    const b = keys[i];
    tl.to(
      state,
      {
        camPosX: b.position[0],
        camPosY: b.position[1],
        camPosZ: b.position[2],
        camTgtX: b.target[0],
        camTgtY: b.target[1],
        camTgtZ: b.target[2],
        camFov: b.fov,
        duration: b.t - a.t,
        ease: b.ease ?? camera.defaultEase,
      },
      a.t,
    );
  }

  // --- Техника, песок, частицы ---
  for (const step of steps) {
    const vars: gsap.TweenVars = {
      ...(step.pose ? excavator.poses[step.pose] : {}),
      ...step.to,
      duration: step.duration,
      ease: step.ease ?? 'power1.inOut',
    };
    tl.to(state, vars, step.at);
  }

  phases.forEach((p, i) => tl.addLabel(p.id, i));
  // фиксируем длительность ровно в LAST единиц
  tl.set({}, {}, LAST);
  return tl;
}

let trigger: ScrollTrigger | null = null;
/** Пока идёт переход по клику — snap не должен «докатывать» по инерции к соседней фазе */
let navTarget: number | null = null;
let navReset = 0;

/** Привязывает таймлайн к скролл-контейнеру. Возвращает функцию очистки. */
export function attachScroll(trackEl: HTMLElement) {
  const tl = buildMasterTimeline();
  ScrollTrigger.config({ ignoreMobileResize: true });

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  trigger = ScrollTrigger.create({
    trigger: trackEl,
    start: 'top top',
    end: 'bottom bottom',
    animation: tl,
    scrub: reduceMotion ? true : scroll.scrub,
    snap: scroll.snap.enabled
      ? {
          snapTo: (value: number) => (navTarget !== null ? navTarget : Math.round(value * LAST) / LAST),
          duration: scroll.snap.duration,
          delay: scroll.snap.delay,
          ease: scroll.snap.ease,
        }
      : undefined,
    onUpdate(self) {
      const time = self.progress * LAST;
      phaseStore.set(Math.round(time));
    },
  });

  // Прогресс анимации (с учётом scrub-сглаживания) — для HUD
  tl.eventCallback('onUpdate', () => {
    phaseStore.emitProgress(tl.progress(), tl.time());
  });

  if (DEBUG) {
    // window.__seek(2.4) — заморозить таймлайн в точке (для настройки поз); __seek() — вернуть скролл
    (window as unknown as { __seek: (t?: number) => void }).__seek = (t?: number) => {
      if (t === undefined) return trigger?.enable();
      trigger?.disable(false);
      tl.time(t);
      phaseStore.set(Math.round(t));
    };
  }

  return () => {
    trigger?.kill();
    trigger = null;
    tl.kill();
  };
}

/** Переход к фазе по клику: плавный скролл к нужной точке прогресса ScrollTrigger. */
export function goToPhase(index: number, mode: 'smooth' | 'instant' = scroll.navigation.mode) {
  if (!trigger) return;
  const i = Math.max(0, Math.min(LAST, index));
  const y = trigger.start + ((trigger.end - trigger.start) * i) / LAST;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  gsap.killTweensOf(window);
  navTarget = i / LAST;
  window.clearTimeout(navReset);
  const release = () => {
    navReset = window.setTimeout(() => (navTarget = null), 1200);
  };
  if (mode === 'instant' || reduceMotion) {
    window.scrollTo(0, y);
    release();
    return;
  }
  const distance = Math.abs(window.scrollY - y) / Math.max(1, trigger.end - trigger.start);
  gsap.to(window, {
    scrollTo: { y, autoKill: true, onAutoKill: () => (navTarget = null) },
    duration: Math.max(0.5, scroll.navigation.duration * Math.sqrt(distance * LAST) * 0.6),
    ease: scroll.navigation.ease,
    onComplete: release,
    onInterrupt: () => {
      navTarget = null;
    },
  });
}

/** Плавный скролл к блоку страницы (с учётом фиксированной шапки). */
export function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  // меряем только верхнюю строку шапки: раскрытое мобильное меню в этот момент ещё не закрылось
  const header = document.querySelector('header > div')?.getBoundingClientRect().height ?? 0;
  const y = el.getBoundingClientRect().top + window.scrollY - header + 1;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  gsap.killTweensOf(window);
  navTarget = null;
  if (reduceMotion) {
    window.scrollTo(0, y);
    return;
  }
  const dist = Math.abs(window.scrollY - y) / window.innerHeight;
  gsap.to(window, { scrollTo: { y, autoKill: true }, duration: Math.min(1.6, 0.5 + dist * 0.12), ease: 'power2.inOut' });
}
