import { useEffect, useRef, useState } from 'react';
import { sound, toggleSound } from '../lib/audio';
import { getLocale, t, type Text } from '../lib/i18n';
import { lockScroll } from '../lib/scroll';
import { useStore } from '../lib/store';
import { Wordmark } from './Wordmark';

/** `from` is where a chapter begins, when that is before the place its link goes to. */
const links: Array<{ id: string; from?: string; label: Text }> = [
  { id: 'about', label: { en: 'About', fr: 'À propos' } },
  { id: 'skills', label: { en: 'Skills', fr: 'Compétences' } },
  { id: 'projects', from: 'studio', label: { en: 'Projects', fr: 'Projets' } },
  { id: 'certificates', label: { en: 'Certificates', fr: 'Certificats' } },
  { id: 'guitar', label: { en: 'Guitar', fr: 'Guitare' } },
  { id: 'library', label: { en: 'Library', fr: 'Bibliothèque' } },
  { id: 'contact', from: 'internship', label: { en: 'Contact', fr: 'Contact' } },
];

/** Moves the moon along its arc and matches the header to the section behind it. */
function useSkyPosition() {
  const header = useRef<HTMLElement>(null);
  const [current, setCurrent] = useState('');

  useEffect(() => {
    const element = header.current;
    if (!element) return;
    const sections = links.map(({ id, from }) => document.getElementById(from ?? id)).filter((s): s is HTMLElement => s !== null);
    const tones = [...document.querySelectorAll<HTMLElement>('[data-tone]')];
    const moon = element.querySelector<HTMLElement>('.nav__moon')!;
    const list = element.querySelector<HTMLElement>('.nav__list')!;
    let frame = 0;

    const update = () => {
      frame = 0;
      const line = 36;
      let tone = 'dark';
      let plate = 'transparent';
      for (const item of tones) {
        const box = item.getBoundingClientRect();
        if (box.top > line || box.bottom <= line) continue;
        tone = item.dataset.tone ?? tone;
        plate = item.dataset.plate ?? 'transparent';
      }
      element.dataset.tone = tone;
      element.style.setProperty('--plate', plate);

      const middle = window.innerHeight * 0.5;
      const tops = sections.map((s) => s.getBoundingClientRect().top - middle);
      const index = tops.findLastIndex((top) => top <= 0);
      setCurrent(index < 0 ? '' : links[index].id);

      const anchors = [...list.children] as HTMLElement[];
      const width = list.clientWidth;
      if (!width) return;
      const centre = (i: number) => anchors[i].offsetLeft + anchors[i].offsetWidth / 2;
      let x: number;
      if (index < 0) {
        const lead = Math.min(1, Math.max(0, 1 - tops[0] / (sections[0].offsetTop || 1)));
        x = centre(0) * lead ** 3;
      } else {
        const next = index + 1;
        const start = tops[index];
        const end = next < tops.length ? tops[next] : sections[index].getBoundingClientRect().bottom - window.innerHeight - middle * 0.02;
        const part = Math.min(1, Math.max(0, -start / (end - start || 1)));
        const target = next < anchors.length ? centre(next) : centre(index);
        x = centre(index) + (target - centre(index)) * Math.max(0, part * 4 - 3);
      }
      const t = x / width;
      moon.style.transform = `translate3d(${x}px, ${(4 * t * (1 - t) * -16.4).toFixed(2)}px, 0)`;
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);

  return { header, current };
}

export function Header() {
  const { header, current } = useSkyPosition();
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const soundState = useStore(sound);
  const other =
    getLocale() === 'en' ? { code: 'fr', path: './fr/', label: 'FR, version française' } : { code: 'en', path: '../', label: 'EN, English version' };

  useEffect(() => {
    if (!open) return;
    lockScroll(true);
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      menuButton.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      lockScroll(false);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <header ref={header} className={`header ${open ? 'is-open' : ''}`} data-tone="dark">
      <a className="header__logo" href="#top" aria-label={t({ en: 'Taha Bouras, back to the top', fr: 'Taha Bouras, retour en haut' })}>
        <Wordmark />
      </a>

      <nav className="nav" aria-label={t({ en: 'Sections', fr: 'Rubriques' })}>
        <svg className="nav__arc" viewBox="0 0 100 22" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 21Q50-19 100 21" />
        </svg>
        <span className="nav__moon" aria-hidden="true" />
        <ul className="nav__list" id="menu">
          {links.map(({ id, label }) => (
            <li key={id}>
              <a href={`#${id}`} aria-current={current === id ? 'true' : undefined} onClick={() => setOpen(false)}>
                {t(label)}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="header__tools">
        <a className="header__lang" href={`${other.path}${current && `#${current}`}`} hrefLang={other.code} lang={other.code} aria-label={other.label}>
          {other.code.toUpperCase()}
        </a>
        <button type="button" className={`header__sound is-${soundState}`} onClick={toggleSound} aria-pressed={soundState === 'on'} aria-label={t({ en: 'Sound', fr: 'Son' })}>
          <span aria-hidden="true"><i /><i /><i /><i /></span>
        </button>
        <button ref={menuButton} type="button" className="header__menu" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}>
          {open ? t({ en: 'Close', fr: 'Fermer' }) : 'Menu'}
        </button>
      </div>
    </header>
  );
}
