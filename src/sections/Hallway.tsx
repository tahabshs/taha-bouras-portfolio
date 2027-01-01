import { SectionEdge } from '../components/SectionEdge';
import { t } from '../lib/i18n';

/** A few steps of plain wall between the work and the rest of the day. */
export function Hallway() {
  return (
    <section id="hallway" className="hallway" data-tone="light" data-plate="var(--powder)">
      <SectionEdge shape="merlons" />
      <h2 data-reveal>{t({ en: 'Okay, enough about work.', fr: 'Bon, assez parlé boulot.' })}</h2>
      <p data-reveal>{t({ en: 'After the code comes the gym, and after the gym I come home to this.', fr: 'Après le code, la salle de sport. Et après la salle, je rentre ici.' })}</p>
    </section>
  );
}
