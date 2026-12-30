import { useEffect, useRef, type CSSProperties } from 'react';
import { archPath, archStones, keystone } from '../lib/arch';
import { gsap, isImmersive, ScrollTrigger } from '../lib/scroll';

interface Props {
  /** Colour of the wall, which is the background of the section above. */
  wall: string;
  stones: [string, string];
  /** Painted on the wall above the doorway. */
  title?: string;
  titleColour?: string;
  /** Header colours before and after the doorway fills the screen. */
  tone: ['dark' | 'light', 'dark' | 'light'];
}

const RING = 0.15;
const PER_SIDE = 9;
const shape = { width: 1, jamb: 0.62, bulge: 0.1, point: 0.08 };
const wedges = archStones(shape, RING, PER_SIDE);
const crown = keystone(shape, RING);

/**
 * The passage between a flat section and a 3D scene: a wall with one arched doorway.
 * Scrolling walks the visitor through it.
 */
export function ArchGate({ wall, stones, title, titleColour, tone }: Props) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = root.current;
    if (!element || !isImmersive()) return;
    const hole = element.querySelector<SVGPathElement>('.gate__wall')!;
    const ring = element.querySelector<SVGGElement>('.gate__ring')!;
    const heading = element.querySelector<HTMLElement>('.gate__title');
    let width = 0;
    let height = 0;

    const draw = (progress: number) => {
      const door = Math.min(height * 0.42, width * 0.62);
      const widest = Math.max((width * 1.3) / door, (height * 1.25) / (door * 0.62));
      const scale = widest ** gsap.parseEase('power1.in')(progress);
      const size = door * scale;
      const base = height + (scale - 1) * door * 0.42;
      // Tall screens get a taller door.
      const jamb = height > width ? 1.12 : shape.jamb;
      const spec = { ...shape, width: size, jamb: size * jamb };
      hole.setAttribute('d', `M0 0H${width}V${height + 2}H0Z${archPath(spec, width / 2, base)}`);
      ring.setAttribute('transform', `translate(${width / 2} ${base - (jamb - shape.jamb) * size}) scale(${size})`);
      if (heading) {
        heading.style.transform = `translate3d(0, ${-progress * height * 0.5}px, 0) scale(${1 + progress * 0.9})`;
        heading.style.opacity = String(Math.max(0, 1 - progress * 3.2));
      }
      element.dataset.tone = tone[progress > 0.74 ? 1 : 0];
    };
    const measure = () => {
      width = element.clientWidth;
      height = element.firstElementChild!.clientHeight;
    };
    measure();
    const trigger = ScrollTrigger.create({
      trigger: element,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => draw(self.progress),
      onRefresh: (self) => {
        measure();
        draw(self.progress);
      },
    });
    draw(trigger.progress);
    return () => trigger.kill();
  }, [tone]);

  return (
    <div ref={root} className="gate" data-tone={tone[0]} aria-hidden="true">
      <div className="gate__view">
        <svg className="gate__drawing">
          <path className="gate__wall" fillRule="evenodd" fill={wall} />
          <g className="gate__ring">
            {wedges.map((d, i) => (
              <path key={i} d={d} fill={stones[(i < PER_SIDE ? i : wedges.length - 1 - i) % 2]} />
            ))}
            <path d={crown} fill={stones[1]} />
          </g>
        </svg>
        {title && <p className="gate__title" style={{ color: titleColour, '--chars': title.length } as CSSProperties}>{title}</p>}
      </div>
    </div>
  );
}
