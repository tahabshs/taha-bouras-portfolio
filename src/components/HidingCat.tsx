import { useEffect, useRef, type MouseEvent } from 'react';
import { petCat } from '../lib/cats';
import { floatHearts } from '../lib/hearts';
import { t } from '../lib/i18n';

/** A black cat that peeks over an edge and watches the pointer. */
export function HidingCat({ className = '' }: { className?: string }) {
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const element = button.current;
    if (!element) return;
    let visible = false;
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      element.classList.toggle('is-peeking', visible);
    }, { threshold: 0.2 });
    observer.observe(element.parentElement ?? element);
    const watch = (event: PointerEvent) => {
      if (!visible) return;
      const box = element.getBoundingClientRect();
      const dx = event.clientX - (box.left + box.width / 2);
      const dy = event.clientY - (box.top + box.height / 2);
      const reach = Math.hypot(dx, dy) || 1;
      const amount = Math.min(1, reach / 160);
      element.style.setProperty('--look-x', String((dx / reach) * amount));
      element.style.setProperty('--look-y', String((dy / reach) * amount));
    };
    window.addEventListener('pointermove', watch, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('pointermove', watch);
    };
  }, []);

  const pet = (event: MouseEvent<HTMLButtonElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    petCat();
    floatHearts(box.left + box.width / 2, box.top);
    event.currentTarget.classList.remove('is-happy');
    void event.currentTarget.offsetWidth;
    event.currentTarget.classList.add('is-happy');
  };

  return (
    <button ref={button} type="button" className={`cat ${className}`} onClick={pet} aria-label={t({ en: 'Pet the cat', fr: 'Caresser le chat' })}>
      <svg viewBox="0 0 120 92" aria-hidden="true">
        <path className="cat__fur" d="M10 92C6 66 9 34 17 5 18 1 22 1 25 4L45 24C54 21 66 21 75 24L95 4C98 1 102 1 103 5 111 34 114 66 110 92Z" />
        <g className="cat__eyes">
          {[37, 83].map((x) => (
            <g key={x} transform={`translate(${x} 53)`}>
              <ellipse rx="15.500" ry="13.500" className="cat__iris" />
              <g className="cat__pupil">
                <ellipse rx="5" ry="10.500" />
                <circle cx="-4" cy="-4.500" r="2.300" fill="#f1f6f3" />
              </g>
            </g>
          ))}
        </g>
        <path className="cat__nose" d="M56 70H64L60 74.500Z" />
      </svg>
    </button>
  );
}
