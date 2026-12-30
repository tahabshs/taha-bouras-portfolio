import { useRef, type CSSProperties } from 'react';
import portraitSmall from '../assets/images/portrait-small.webp';
import portrait from '../assets/images/portrait.webp';
import { HidingCat } from '../components/HidingCat';
import { clubs, languages, path as steps } from '../content/about';
import { site } from '../content/site';
import { archPath, measureArch } from '../lib/arch';
import { useAge, useScrollScene } from '../lib/hooks';
import { list, t, type Text } from '../lib/i18n';
import { gsap } from '../lib/scroll';

const statement: Text = {
  en: 'With two friends, I run Trefellas, a small web studio in Meknes. So far we’ve made sites for a journalist, a charity and a business that repairs car headlights at your door.',
  fr: 'Avec deux amis, je fais tourner Trefellas, un petit studio web à Meknès. Nous avons déjà fait des sites pour une journaliste, une association et une entreprise qui rénove les phares de voiture devant chez vous.',
};

const frame = { width: 100, jamb: 64, bulge: 0.1, point: 0.08 };
const frameTop = measureArch(frame).apex;
/**
 * The photo box is as wide as the arch and twice as high. Below the widest point of
 * the arch the photo follows its sides; above that the hair is free to stick out.
 */
const cropPath = (() => {
  const { half, offset, radius, centerY } = measureArch(frame);
  const drop = Math.asin((centerY - frame.jamb) / radius);
  const right = Array.from({ length: 9 }, (_, i) => {
    const angle = (-drop * i) / 8;
    return [half + Math.cos(angle) * radius - offset, centerY + Math.sin(angle) * radius];
  });
  const outline = [[-60, 200], [160, 200], [160, centerY], ...right, [100, 0], [0, 0], ...right.map(([x, y]) => [100 - x, y]).reverse(), [-60, centerY]];
  return `polygon(${outline.map(([x, y]) => `${x.toFixed(2)}% ${(100 - y / 2).toFixed(2)}%`).join(',')})`;
})();
const niche = { width: 100, jamb: 104, bulge: 0, point: 0.5 };
const nicheTop = measureArch(niche).apex;

/** One step of the way here, inside one arch of the arcade. */
function PathArch({ when, title, note, href }: { when: string; title: string; note: string; href?: string }) {
  const Box = href ? 'a' : 'div';
  return (
    <li data-reveal>
      <Box className="step" href={href} style={{ '--chars': Math.max(4, when.length) } as CSSProperties}>
        <svg className="step__arch" viewBox={`0 0 100 ${nicheTop.toFixed(2)}`} aria-hidden="true">
          <path d={archPath(niche, 50, nicheTop)} />
        </svg>
        <span className="step__when">{when}</span>
        <strong>{title}</strong>
        <span className="step__note">{note}</span>
      </Box>
    </li>
  );
}

export function About() {
  const root = useRef<HTMLElement>(null);
  const age = useAge();

  useScrollScene(root, () => {
    const sway = window.innerWidth > window.innerHeight ? 1 : 0.35;
    const meet = { trigger: '.about__meet', start: 'top bottom', end: 'bottom top', scrub: true };
    gsap
      .timeline({ defaults: { ease: 'none' }, scrollTrigger: meet })
      .fromTo('.about__hi', { xPercent: 16 * sway }, { xPercent: -18 * sway }, 0)
      .fromTo('.about__taha', { xPercent: -10 * sway }, { xPercent: 16 * sway }, 0)
      .fromTo('.about__photo', { yPercent: 9, scale: 0.96 }, { yPercent: -3, scale: 1.04 }, 0);

    gsap.fromTo(
      '.about__statement span',
      { opacity: 0.16 },
      { opacity: 1, stagger: 0.5, ease: 'none', scrollTrigger: { trigger: '.about__statement', start: 'top 78%', end: 'bottom 48%', scrub: true } },
    );
  });

  return (
    <section ref={root} id="about" className="about" data-tone="light" data-plate="var(--powder)">
      <div className="about__meet">
        <h2 className="about__title">
          <span className="about__hi">{t({ en: 'Hi, I’m', fr: 'Je suis' })}</span>{' '}
          <span className="about__taha">{site.firstName}.</span>
        </h2>

        <figure className="about__figure">
          <HidingCat className="cat--portrait" />
          <svg className="about__arch" viewBox={`-5.600 0 111.200 ${frameTop.toFixed(2)}`} aria-hidden="true">
            <path d={archPath(frame, 50, frameTop)} />
          </svg>
          <div className="about__crop" style={{ clipPath: cropPath }}>
            <img
              className="about__photo"
              src={portrait}
              srcSet={`${portraitSmall} 620w, ${portrait} 941w`}
              sizes="(max-width: 700px) 84vw, 520px"
              width="941"
              height="1349"
              alt={t({
                en: 'Taha: short curly black hair, a black hoodie, looking straight at the camera',
                fr: 'Taha : cheveux noirs, courts et bouclés, sweat à capuche noir, le regard vers l’objectif',
              })}
              loading="lazy"
              decoding="async"
            />
          </div>
        </figure>

        <p className="about__left">
          {t({
            en: `I’m ${age} and I live in ${site.city.en}. I study web development at ${site.school}.`,
            fr: `J’ai ${age} ans et j’habite à ${site.city.fr}. J’étudie le développement web à l’${site.school}.`,
          })}
        </p>
        <p className="about__right">
          {t({
            en: 'I like building the whole thing: the page you see and the database you don’t.',
            fr: 'J’aime tout construire : la page que vous voyez et la base de données que vous ne voyez pas.',
          })}
        </p>
      </div>

      <p className="about__statement">
        {t(statement).split(' ').map((word, i) => (
          <span key={i}>{word} </span>
        ))}
      </p>

      <div className="about__also">
        <p>
          {t({ en: 'I speak ', fr: 'Je parle ' })}
          {list(languages.map(({ name, level }) => `${t(name)} (${t(level)})`))}.
        </p>
        <p>
          {t({ en: 'After class there’s ', fr: 'Après les cours, il y a ' })}
          {list(clubs.map(({ name, note }) => `${name} (${t(note)})`))}.
        </p>
      </div>

      <ol className="about__path" style={{ '--steps': steps.length + (site.internship.open ? 1 : 0) } as CSSProperties} aria-label={t({ en: 'My path', fr: 'Mon parcours' })}>
        {steps.map(({ when, title, note }) => (
          <PathArch key={when.en + title.en} when={t(when)} title={t(title)} note={t(note)} />
        ))}
        {site.internship.open && (
          <PathArch
            href="#internship"
            when={t({ en: 'Next', fr: 'Après' })}
            title={t({ en: 'Your company?', fr: 'Votre entreprise ?' })}
            note={t({ en: 'This arch is still free', fr: 'Cette arche est encore libre' })}
          />
        )}
      </ol>
    </section>
  );
}
