import { useEffect, useEffectEvent, useState, type RefObject } from 'react';
import { ageOn, site } from '../content/site';
import { gsap, isImmersive, ScrollTrigger } from './scroll';

/** Reports scroll progress (0 to 1) through a tall element with a sticky child. */
export function useWalk(ref: RefObject<HTMLElement | null>, onProgress: (progress: number) => void): void {
  const report = useEffectEvent(onProgress);
  useEffect(() => {
    if (!isImmersive() || !ref.current) return;
    const follow = (self: ScrollTrigger) => report(self.progress);
    const trigger = ScrollTrigger.create({ trigger: ref.current, start: 'top top', end: 'bottom bottom', onUpdate: follow, onRefresh: follow });
    return () => trigger.kill();
  }, [ref]);
}

/** Builds GSAP scroll animations for one section and cleans them up again. */
export function useScrollScene(ref: RefObject<HTMLElement | null>, build: (element: HTMLElement) => void): void {
  const run = useEffectEvent(build);
  useEffect(() => {
    const element = ref.current;
    if (!isImmersive() || !element) return;
    const context = gsap.context(() => run(element), element);
    return () => context.revert();
  }, [ref]);
}

/** Scrolls to a point inside a walk, given as progress from 0 to 1. */
export function walkPosition(walk: HTMLElement, progress: number): number {
  const top = walk.getBoundingClientRect().top + window.scrollY;
  return top + (walk.offsetHeight - window.innerHeight) * progress;
}

/** Computed at build time first, so the static page and the live page agree. */
export function useToday(): Date {
  const [today, setToday] = useState(() => new Date(`${__BUILD_DATE__}T12:00:00`));
  useEffect(() => setToday(new Date()), []);
  return today;
}

export const useAge = (): number => ageOn(useToday());

/** The time on Taha's clock, or null before the page is interactive. */
export function useLocalClock(): { text: string; hour: number } | null {
  const [clock, setClock] = useState<{ text: string; hour: number } | null>(null);
  useEffect(() => {
    const format = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: site.timeZone });
    const update = () => {
      const text = format.format(new Date());
      setClock((old) => (old?.text === text ? old : { text, hour: Number(text.slice(0, 2)) }));
    };
    update();
    const timer = window.setInterval(update, 5000);
    return () => window.clearInterval(timer);
  }, []);
  return clock;
}
