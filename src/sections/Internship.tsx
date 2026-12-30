import cv from '../assets/images/cv.webp';
import { HidingCat } from '../components/HidingCat';
import { SectionEdge } from '../components/SectionEdge';
import { site } from '../content/site';
import { publicFile, t } from '../lib/i18n';

/** What Taha is looking for, and the paper that goes with it. */
export function Internship() {
  const { open, dates } = site.internship;
  return (
    <section id="internship" className="internship" data-tone="light" data-plate="var(--saffron)">
      <SectionEdge shape="merlons" />
      <div className="internship__text">
        <h2>{open ? t({ en: 'One month. Put me to work.', fr: 'Un mois. Au travail.' }) : t({ en: 'The one-page version.', fr: 'La version en une page.' })}</h2>
        {open && (
          <p>
            {t({
              en: 'I’m looking for a one-month internship in web development, front end or back end. I bring the code. The cat stays home.',
              fr: 'Je cherche un stage d’un mois en développement web, front-end ou back-end. J’apporte le code. Le chat reste à la maison.',
            })}{' '}
            {t(dates)}
          </p>
        )}
        <p className="internship__actions">
          <a className="button" href={publicFile(site.cv)} download data-magnetic>{t({ en: 'Download my CV', fr: 'Télécharger mon CV' })}</a>
          <a className="button button--quiet" href="#contact" data-magnetic>{t({ en: 'Write to me', fr: 'M’écrire' })}</a>
        </p>
      </div>
      <div className="internship__desk">
        <HidingCat className="cat--cv" />
        <a className="internship__cv" href={publicFile(site.cv)} target="_blank" rel="noreferrer">
          <img src={cv} width="674" height="872" alt={t({ en: 'My CV, one page, in French. Opens the PDF.', fr: 'Mon CV, une page. Ouvre le PDF.' })} loading="lazy" decoding="async" />
        </a>
      </div>
    </section>
  );
}
