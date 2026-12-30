import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);
// Phones resize the window whenever the address bar slides away. That is not a new layout.
ScrollTrigger.config({ ignoreMobileResize: true });
export { gsap, ScrollTrigger };

let lenis: Lenis | null = null;

/** True for the full experience; false with reduced motion or without WebGL. */
export const isImmersive = () => document.documentElement.classList.contains('immersive');

export function startSmoothScroll(): () => void {
  if (!isImmersive()) return () => {};
  const instance = new Lenis({ lerp: 0.11, wheelMultiplier: 0.95, anchors: false });
  lenis = instance;
  if (import.meta.env.DEV) Object.assign(window, { lenis: instance });
  instance.on('scroll', ScrollTrigger.update);
  const tick = (time: number) => instance.raf(time * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);
  if (document.documentElement.classList.contains('is-locked')) instance.stop();
  return () => {
    gsap.ticker.remove(tick);
    instance.destroy();
    lenis = null;
  };
}

export function lockScroll(locked: boolean): void {
  if (lenis) {
    if (locked) lenis.stop();
    else lenis.start();
  }
  document.documentElement.classList.toggle('is-locked', locked);
}

/** Scrolls to a distance from the top of the page, in pixels. */
export function scrollToY(y: number): void {
  if (lenis) lenis.scrollTo(y, { duration: 1.4, force: true });
  else window.scrollTo({ top: y });
}

/** The same without the journey. */
export function jumpToY(y: number): void {
  if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
  else window.scrollTo({ top: y, behavior: 'instant' });
  ScrollTrigger.update();
}

export function scrollToSection(id: string): void {
  const target = document.getElementById(id);
  if (!target) return;
  const done = () => {
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  };
  if (lenis) {
    const distance = Math.abs(target.getBoundingClientRect().top) / window.innerHeight;
    lenis.scrollTo(target, { duration: Math.min(2.6, 0.9 + distance * 0.12), force: true, onComplete: done });
  } else {
    target.scrollIntoView();
    done();
  }
}

/** Every `#section` link on the page goes through the smooth scroller. */
export function handleAnchorClicks(): () => void {
  const onClick = (event: MouseEvent) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
    const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
    const id = link?.getAttribute('href')?.slice(1);
    if (!id || !document.getElementById(id)) return;
    event.preventDefault();
    history.replaceState(null, '', id === 'top' ? location.pathname + location.search : `#${id}`);
    scrollToSection(id);
  };
  document.addEventListener('click', onClick);
  return () => document.removeEventListener('click', onClick);
}
