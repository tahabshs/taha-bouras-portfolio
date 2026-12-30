import { useEffect, useRef } from 'react';
import { SceneCat } from '../components/SceneCat';
import { useWorld } from '../components/WorldProvider';
import { site } from '../content/site';
import { useScrollScene } from '../lib/hooks';
import { t } from '../lib/i18n';
import { gsap } from '../lib/scroll';

/** Midnight. The name stands beside the water; scrolling walks through its last letter. */
export function Hero() {
  const root = useRef<HTMLElement>(null);
  const cue = useRef<HTMLParagraphElement>(null);
  const world = useWorld();

  // The sign follows the doorway, wherever the camera puts it on this screen.
  useEffect(() => {
    if (!world) return;
    return world.onFrame((id) => {
      if (id !== 'hero' || !cue.current) return;
      const { medina, stage } = world;
      const { x, y, width } = medina.doorway();
      const { clientWidth, clientHeight } = stage.renderer.domElement;
      cue.current.style.transform = `translate3d(${((x + 1) / 2) * clientWidth}px, ${((1 - y) / 2) * clientHeight}px, 0)`;
      const wide = (width / 2) * clientWidth;
      cue.current.style.fontSize = `${Math.min(24, wide / 3.7)}px`;
      cue.current.style.opacity = String(wide < 52 ? 0 : Math.max(0, 1 - medina.progress * 14));
    });
  }, [world]);

  useScrollScene(root, (element) => {
    const [first, second] = element.querySelectorAll('.hero__line');
    const hidden = { autoAlpha: 0, y: 70 };
    const shown = { autoAlpha: 1, y: 0, duration: 0.07 };
    const gone = { autoAlpha: 0, y: -70, duration: 0.06 };
    gsap
      .timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: '[data-walk]',
          start: 'top top',
          end: 'bottom bottom',
          scrub: true,
          onUpdate: ({ progress }) => {
            const inside = progress > 0.88;
            element.dataset.tone = inside ? 'light' : 'dark';
            element.dataset.plate = inside ? 'var(--powder)' : 'rgb(6 32 31 / 0.66)';
          },
        },
      })
      .to('.hero__opening', { yPercent: -30, autoAlpha: 0, duration: 0.12 }, 0.02)
      .fromTo(first, hidden, shown, 0.17)
      .to(first, gone, 0.42)
      .fromTo(second, hidden, shown, 0.5)
      .to(second, gone, 0.72)
      .set({}, {}, 1);
  });

  return (
    <section ref={root} id="top" className="hero zone" data-scene="hero" data-tone="dark" data-plate="rgb(6 32 31 / 0.66)">
      <div className="hero__walk" data-walk>
        <div className="view">
          <div className="hero__opening">
            <h1 className="hero__name">
              <span className="hero__first">{site.firstName} </span>
              <span className="hero__last">{site.name.replace(`${site.firstName} `, '')}</span>
            </h1>
            <div className="hero__side">
              <p className="hero__role">
                {t({ en: `${site.role.en} in ${site.city.en}, ${site.country.en}.`, fr: `${site.role.fr} à ${site.city.fr}, ${site.country.fr}.` })}
                {site.internship.open && (
                  <>
                    {' '}
                    <a className="link" href="#internship">{t({ en: 'Looking for a one-month internship', fr: 'Je cherche un stage d’un mois' })}</a>
                  </>
                )}
              </p>
              <p className="hero__actions">
                <a className="button" href="#projects" data-magnetic>{t({ en: 'See my projects', fr: 'Voir mes projets' })}</a>
                <a className="button button--quiet" href="#contact" data-magnetic>{t({ en: 'Say hello', fr: 'Me contacter' })}</a>
              </p>
            </div>
          </div>
          <p ref={cue} className="hero__cue" aria-hidden="true">
            <span>{t({ en: 'Scroll to walk in', fr: 'Défilez pour entrer' })}<i /></span>
          </p>
          <p className="hero__line">{t({ en: 'I make websites. The cat supervises.', fr: 'Je fais des sites web. Le chat supervise.' })}</p>
          <p className="hero__line hero__line--door">
            <span>{t({ en: 'It’s open.', fr: 'C’est ouvert.' })}</span> <span>{t({ en: 'Mind the cat.', fr: 'Attention au chat.' })}</span>
          </p>
          <SceneCat scene="hero" label={t({ en: 'Pet the cat on the gate', fr: 'Caresser le chat de la porte' })} />
        </div>
      </div>
    </section>
  );
}
