import { useEffect, useRef } from 'react';
import { t } from '../lib/i18n';
import { gsap, lockScroll } from '../lib/scroll';
import { useWorld } from './WorldProvider';

const MIN_DARKNESS = 1700;
const MAX_WAIT = 9000;

function Eye() {
  return (
    <svg className="intro__eye" viewBox="-50 -40 100 80">
      <defs>
        <radialGradient id="iris" cx="50%" cy="50%" r="52%">
          <stop offset="0" stopColor="#ffd76e" />
          <stop offset=".45" stopColor="#ffbe3d" />
          <stop offset="1" stopColor="#c4560f" />
        </radialGradient>
        <clipPath id="lids">
          <path d="M-47 1C-39-25-20-38 3-38 28-38 44-20 47 5 40 26 22 38-2 38-26 38-42 22-47 1Z" />
        </clipPath>
      </defs>
      <g clipPath="url(#lids)">
        <rect x="-50" y="-40" width="100" height="80" fill="url(#iris)" />
        <g className="intro__pupil">
          <ellipse rx="21" ry="24" />
          <circle cx="-10" cy="-11" r="5.6" fill="#e9e4d6" />
          <circle cx="10" cy="11" r="3" fill="#8d8a80" />
        </g>
      </g>
    </svg>
  );
}

/**
 * Two eyes in the dark. They are plain SVG, so they appear before any 3D has loaded.
 * They blink, and when they open again they belong to the cat in the 3D scene.
 */
export function Intro() {
  const root = useRef<HTMLDivElement>(null);
  const world = useWorld();

  useEffect(() => {
    if (!document.documentElement.classList.contains('is-intro')) return;
    lockScroll(true);
    const follow = (event: PointerEvent) => {
      root.current?.style.setProperty('--look-x', String((event.clientX / window.innerWidth) * 2 - 1));
      root.current?.style.setProperty('--look-y', String((event.clientY / window.innerHeight) * 2 - 1));
      root.current?.classList.add('is-watching');
    };
    window.addEventListener('pointermove', follow, { passive: true });
    // Never leave anyone in the dark: if 3D is slow, show the page anyway.
    const rescue = window.setTimeout(() => {
      lockScroll(false);
      document.documentElement.classList.remove('is-intro', 'asleep');
    }, MAX_WAIT);
    return () => {
      window.clearTimeout(rescue);
      window.removeEventListener('pointermove', follow);
      lockScroll(false);
    };
  }, []);

  useEffect(() => {
    if (!world) return;
    const html = document.documentElement;
    if (!html.classList.contains('is-intro')) {
      world.medina.intro = 1;
      void world.loadRest(1.2);
      return;
    }

    const { medina } = world;
    medina.intro = 0;
    const wake = () => html.classList.remove('asleep');
    const timeline = gsap.timeline({
      delay: Math.max(0, MIN_DARKNESS - performance.now()) / 1000,
      onComplete: () => {
        lockScroll(false);
        void world.loadRest(0.6);
      },
    });
    timeline
      .to(root.current, { '--lids': 0, duration: 0.14, ease: 'power2.in' })
      .add(() => html.classList.remove('is-intro'), '+=0.08')
      .to(medina, { intro: 0.045, duration: 0.35, ease: 'power1.out' })
      .to(medina, { intro: 1, duration: 4.4, ease: 'power1.inOut' }, '+=0.55')
      .add(wake, '-=1.5')
      .add(() => lockScroll(false), '-=1.1');

    // Any sign of impatience speeds the opening up.
    const hurry = () => timeline.timeScale(4.5);
    const events = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const;
    events.forEach((name) => window.addEventListener(name, hurry, { passive: true, once: true }));
    return () => {
      timeline.kill();
      events.forEach((name) => window.removeEventListener(name, hurry));
    };
  }, [world]);

  return (
    <div ref={root} className="intro" aria-hidden="true">
      <div className="intro__eyes">
        <Eye />
        <Eye />
      </div>
      <p className="intro__note">{t({ en: 'One second, finding the light switch', fr: 'Une seconde, je cherche l’interrupteur' })}</p>
    </div>
  );
}
