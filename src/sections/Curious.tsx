import { useEffect, useRef } from 'react';
import { HidingCat } from '../components/HidingCat';
import { SectionEdge } from '../components/SectionEdge';
import { questions } from '../content/curious';
import { t } from '../lib/i18n';
import { gsap, isImmersive, ScrollTrigger } from '../lib/scroll';
import { layThread, lengthAt } from '../lib/thread';

/** The tip of the thread stays at this height of the window. */
const TIP = 0.64;

/** A ball of yarn that gets smaller while the thread runs from question to question, until the cat has it. */
export function Curious() {
  const root = useRef<HTMLElement>(null);
  const line = useRef<SVGPathElement>(null);
  const ball = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const [section, path, yarn] = [root.current, line.current, ball.current];
    if (!section || !path || !yarn) return;
    const items = [...section.querySelectorAll<HTMLElement>('.curious__list > li')];
    const pick = (selector: string) => section.querySelector<HTMLElement>(selector)!;
    const live = isImmersive();
    const state = { length: 0 };
    let thread: ReturnType<typeof layThread> | undefined;

    const draw = () => {
      if (!thread) return;
      const { total, reached } = thread;
      const length = Math.min(state.length, total);
      const { x, y } = path.getPointAtLength(length);
      const left = length / total;
      const size = 1.2 - 0.55 * left;
      path.style.strokeDashoffset = String(total - length);
      yarn.style.transform = `translate(${x}px, ${y}px) scale(${size}) rotate(${length / (yarn.offsetWidth / 2)}rad)`;
      items.forEach((item, i) => item.classList.toggle('is-reached', length >= reached[i] - 8));
      section.classList.toggle('is-caught', left > 0.985);
    };

    const roll = live ? gsap.quickTo(state, 'length', { duration: 0.7, ease: 'power3.out', onUpdate: draw }) : null;
    const follow = () => {
      if (!thread) return;
      const y = window.innerHeight * TIP - section.getBoundingClientRect().top;
      roll?.(lengthAt(thread.stops, y));
    };

    const lay = () => {
      const frame = section.getBoundingClientRect();
      const at = (element: Element) => {
        const box = element.getBoundingClientRect();
        return { x: box.left + box.width / 2 - frame.left, y: box.top + box.height / 2 - frame.top };
      };
      const radius = Math.max(13, Math.min(26, frame.width * 0.016));
      /** The stretch of margin beside a text, level with the text or with the marker itself. */
      const beside = (text: Element, marker: Element, level = at(marker).y) => {
        const { x } = at(marker);
        return { top: { x, y: level }, bottom: { x, y: text.getBoundingClientRect().bottom - frame.top } };
      };
      const intro = pick('.curious__intro p');
      const knots = items.map((item) => beside(item, item.querySelector('.knot')!));
      // The ball reaches the cat while there is still something of the section left to see.
      thread = layThread(at(pick('.curious__start')), beside(intro, pick('.curious__bend'), intro.getBoundingClientRect().top - frame.top), knots, at(pick('.curious__end')), radius, window.innerHeight * 0.24);
      path.setAttribute('d', thread.d);
      path.style.strokeDasharray = String(thread.total);
      if (!live) state.length = thread.total;
      draw();
      follow();
    };

    const observer = new ResizeObserver(lay);
    observer.observe(section);
    void document.fonts.ready.then(lay);
    const trigger = live && ScrollTrigger.create({ trigger: section, start: 'top bottom', end: 'bottom top', onUpdate: follow, onRefresh: follow });
    return () => {
      observer.disconnect();
      if (trigger) trigger.kill();
      gsap.killTweensOf(state);
    };
  }, []);

  return (
    <section ref={root} id="curious" className="curious" data-tone="light" data-plate="var(--chalk)">
      <SectionEdge shape="arcade" />
      <svg className="curious__thread" aria-hidden="true"><path ref={line} /></svg>
      <header className="curious__intro">
        <h2>
          {t({ en: 'Curious as', fr: 'Curieux comme' })} <span>{t({ en: 'a cat', fr: 'un chat' })}<i className="curious__start" /></span>
        </h2>
        <p>
          {t({
            en: 'One question always brings the next one. That’s how I end up with a guitar, a server and Nietzsche on the same desk.',
            fr: 'Une question en amène toujours une autre. Voilà comment on finit avec une guitare, un serveur et Nietzsche sur le même bureau.',
          })}
          <i className="curious__bend" />
        </p>
      </header>
      <ol className="curious__list">
        {questions.map(({ ask, found }) => (
          <li key={ask.en}>
            <i className="knot" />
            <h3>{t(ask)}</h3>
            <p>{t(found)}</p>
          </li>
        ))}
      </ol>
      <div className="curious__cat">
        <svg viewBox="0 0 460 250" aria-hidden="true">
          <path className="curious__tail" d="M404 226C470 232 474 150 430 128 408 118 398 142 414 150" />
          <path d="M116 250C88 226 80 188 90 158 126 108 180 90 248 88 360 84 440 150 434 218 432 240 420 250 400 250Z" />
          <path className="curious__paw" d="M150 214C116 206 84 214 58 232" />
        </svg>
        <HidingCat className="cat--yarn" />
        <i className="curious__end" />
      </div>
      <div ref={ball} className="yarn" aria-hidden="true">
        <svg viewBox="-50 -50 100 100">
          <circle r="47" fill="var(--clay)" />
          <g fill="none" strokeWidth="4" strokeLinecap="round">
            <path d="M-39-24Q0-50 39-24M-45-6Q0-34 45-6M-45 12Q-2-14 45 10M-39 25Q-6 6 40 24" stroke="var(--clay-dark)" />
            <path d="M-24 39Q-44-2-16-43M-6 45Q-26-2 4-45M14 43Q-4 0 24-39M32 33Q18 4 38-24" stroke="var(--clay-light)" />
          </g>
        </svg>
      </div>
    </section>
  );
}
