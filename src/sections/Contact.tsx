import { useState } from 'react';
import { ArchGate } from '../components/ArchGate';
import { ContactForm } from '../components/ContactForm';
import { SceneCat } from '../components/SceneCat';
import { site } from '../content/site';
import { useLocalClock, useToday } from '../lib/hooks';
import { publicFile, t } from '../lib/i18n';

function CopyEmail() {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(site.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      window.location.href = `mailto:${site.email}`;
    }
  };
  return (
    <button type="button" className="contact__copy" onClick={copy}>
      <span aria-live="polite">{copied ? t({ en: 'Copied', fr: 'Copié' }) : t({ en: 'Copy', fr: 'Copier' })}</span>
    </button>
  );
}

function Clock() {
  const clock = useLocalClock();
  if (!clock) return <p className="contact__clock">&nbsp;</p>;
  return (
    <p className="contact__clock">
      {t({ en: `It’s ${clock.text} in ${site.city.en}.`, fr: `Il est ${clock.text} à ${site.city.fr}.` })}{' '}
      {clock.hour < 7
        ? t({ en: 'I’m probably asleep. The cat isn’t.', fr: 'Je dors sûrement. Pas le chat.' })
        : t({ en: 'Good time to write.', fr: 'Bon moment pour écrire.' })}
    </p>
  );
}

function Footer() {
  const year = useToday().getFullYear();
  return (
    <footer className="footer">
      <p>© {year} {site.name}</p>
      <p><a className="link" href="#top">{t({ en: 'Back to midnight', fr: 'Retour à minuit' })}</a></p>
    </footer>
  );
}

/** Sunrise. The same view as the opening, with the light on. */
export function Contact() {
  return (
    <section id="contact" className="contact zone" data-scene="finale">
      <ArchGate wall="var(--saffron)" stones={['var(--clay)', 'var(--night)']} title={t({ en: 'Good morning.', fr: 'Bonjour.' })} titleColour="var(--night)" tone={['light', 'light']} />
      <div className="contact__walk" data-walk data-tone="light" data-plate="rgb(224 158 136 / 0.94)">
        <div className="contact__greeting">
          <h2 className="contact__title">
            {site.internship.open ? t({ en: 'Need an intern?', fr: 'Besoin d’un stagiaire ?' }) : t({ en: 'Got an idea?', fr: 'Une idée ?' })}
          </h2>
          <p className="contact__or">{t({ en: 'Or just want to talk guitar? That works too.', fr: 'Ou juste envie de parler guitare ? Ça marche aussi.' })}</p>
          <Clock />
          <SceneCat scene="finale" label={t({ en: 'Pet the cat at sunrise', fr: 'Caresser le chat du matin' })} />
        </div>
        <div className="contact__desk">
          <ContactForm />
          <address className="contact__direct">
            <p className="contact__email">
              <a href={`mailto:${site.email}`}>{site.email}</a>
              <CopyEmail />
            </p>
            <p><a className="link" href={`tel:${site.phone.replaceAll(' ', '')}`}>{site.phone}</a></p>
            <ul>
              {site.links.map(({ label, href }) => (
                <li key={label}><a className="link" href={href} target="_blank" rel="noreferrer">{label}</a></li>
              ))}
              {site.cv && <li><a className="link" href={publicFile(site.cv)} target="_blank" rel="noreferrer">{t({ en: 'My CV', fr: 'Mon CV' })}</a></li>}
            </ul>
          </address>
        </div>
      </div>
      <Footer />
    </section>
  );
}
