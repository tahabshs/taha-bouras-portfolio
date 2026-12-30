import { useRef, type CSSProperties } from 'react';
import { SectionEdge } from '../components/SectionEdge';
import { studioSites } from '../content/projects';
import { useScrollScene } from '../lib/hooks';
import { t } from '../lib/i18n';
import { projectImage } from '../lib/images';
import { gsap } from '../lib/scroll';

/** Client work with Trefellas, hung on a wall in no particular order. */
export function Studio() {
  const root = useRef<HTMLElement>(null);

  // Each picture travels at its own speed, so the wall never looks like a grid.
  useScrollScene(root, (element) => {
    const reach = window.innerWidth > 800 ? 90 : 26;
    element.querySelectorAll<HTMLElement>('.work').forEach((work, i) => {
      const drift = reach * [0.5, 1.1, 0.8, 0.3, 1, 0.6][i % 6];
      gsap.fromTo(work, { y: drift }, { y: -drift, ease: 'none', scrollTrigger: { trigger: work, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
  });

  return (
    <section ref={root} id="studio" className="studio" data-tone="light" data-plate="var(--chalk)">
      <SectionEdge shape="arcade" />
      <header className="studio__intro">
        <h2>{t({ en: 'Out in the wild', fr: 'Déjà en ligne' })}</h2>
        <p>
          {t({
            en: 'Trefellas is three friends in Meknes, me included. These sites are online and have real people on the other side. Click, they work.',
            fr: 'Trefellas, c’est trois amis à Meknès, moi compris. Ces sites sont en ligne, avec de vraies personnes derrière. Cliquez, ils marchent.',
          })}
        </p>
      </header>
      <ul className="studio__wall">
        {studioSites.map(({ name, line, link, picture, size: [width, height] }) => (
          <li key={name} className="work">
            <a href={link} target="_blank" rel="noreferrer">
              <span className="work__picture"><img src={projectImage(picture)} width={width} height={height} alt="" loading="lazy" decoding="async" /></span>
              <strong style={{ '--chars': name.length } as CSSProperties}>{name}</strong>
              <span className="work__line">{t(line)}<span className="sr-only">{t({ en: ', opens in a new tab', fr: ', ouvre un nouvel onglet' })}</span></span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
