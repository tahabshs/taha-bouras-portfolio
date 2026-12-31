import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { projects, type Project } from '../content/projects';
import { archPath, measureArch } from '../lib/arch';
import { doorColour } from '../lib/door-colours';
import { t } from '../lib/i18n';
import { projectImage } from '../lib/images';
import { isImmersive } from '../lib/scroll';
import { HidingCat } from './HidingCat';

const room = { width: 100, jamb: 64, bulge: 0.1, point: 0.08 };
const roomTop = measureArch(room).apex;
const newTab = { target: '_blank', rel: 'noreferrer' };

/** Nothing to photograph yet, so the cat is guarding the building site. */
function EmptyRoom() {
  return (
    <div className="room__empty">
      <svg viewBox={`-6 0 112 ${roomTop.toFixed(2)}`} aria-hidden="true">
        <path d={archPath(room, 50, roomTop)} />
      </svg>
      <HidingCat className="cat--room" />
    </div>
  );
}

/** A picture with several states, like the thing it shows. It moves on by itself until somebody clicks. */
function Reel({ files, note, title }: { files: string[]; note: string; title: string }) {
  const [current, setCurrent] = useState(0);
  const [touched, setTouched] = useState(false);
  const next = () => setCurrent((index) => (index + 1) % files.length);

  useEffect(() => {
    if (touched || !isImmersive()) return;
    const timer = window.setInterval(next, 2600);
    return () => window.clearInterval(timer);
  });

  return (
    <div className="room__reel">
      <p>{note}</p>
      <button
        type="button"
        onClick={() => {
          setTouched(true);
          next();
        }}
        aria-label={`${title}. ${note}`}
      >
        {files.map((file, i) => (
          <img key={file} className={i === current ? 'is-on' : ''} src={projectImage(file)} width="1440" height="900" alt="" loading="lazy" decoding="async" />
        ))}
      </button>
    </div>
  );
}

function Pictures({ project }: { project: Project }) {
  const [wide, more, phone] = [project.pictures.wide, project.pictures.more, project.pictures.phone].map(projectImage);
  if (!wide) return <EmptyRoom />;
  return (
    <div className={`room__pictures ${phone ? '' : 'room__pictures--single'}`}>
      <img className="room__wide" src={wide} width="1440" height="900" alt={t({ en: `${project.title} on a computer`, fr: `${project.title} sur ordinateur` })} decoding="async" />
      {phone && <img className="room__phone" src={phone} width="560" height="1212" alt={t({ en: `${project.title} on a phone`, fr: `${project.title} sur téléphone` })} loading="lazy" decoding="async" />}
      {more && <img className="room__more" src={more} width="1440" height="900" alt={t({ en: `Another page of ${project.title}`, fr: `Une autre page de ${project.title}` })} loading="lazy" decoding="async" />}
    </div>
  );
}

interface Props {
  /** The project whose door is open, or null. */
  project: Project | null;
  onLeave: () => void;
  onNext: (slug: string) => void;
  /** Called when the room has finished closing. */
  onClosed: () => void;
}

/** The room behind a door: everything about one project. */
export function ProjectPage({ project, onLeave, onNext, onClosed }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  // The room keeps its contents while it closes.
  const last = useRef<Project | null>(null);
  if (project) last.current = project;
  const shown = project ?? last.current;

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (project) {
      element.classList.remove('is-closing');
      if (!element.open) element.showModal();
      element.scrollTop = 0;
      element.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
      return;
    }
    if (!element.open) return;
    element.classList.add('is-closing');
    let closed = false;
    const close = () => {
      if (closed) return;
      closed = true;
      element.close();
      onClosed();
    };
    element.addEventListener('animationend', close, { once: true });
    const rescue = window.setTimeout(close, 700);
    return () => {
      window.clearTimeout(rescue);
      element.removeEventListener('animationend', close);
    };
    // Only a change of project opens or closes the room.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project]);

  const index = shown ? projects.indexOf(shown) : 0;
  const next = projects[(index + 1) % projects.length];
  const goNext = (event: MouseEvent) => {
    event.preventDefault();
    onNext(next.slug);
  };

  return (
    <dialog
      ref={dialog}
      className="room"
      aria-labelledby="room-title"
      data-lenis-prevent
      style={{ '--door': doorColour(index), '--next-door': doorColour((index + 1) % projects.length) } as CSSProperties}
      onCancel={(event) => {
        event.preventDefault();
        onLeave();
      }}
    >
      {shown && (
        <>
          <button type="button" className="button button--quiet room__close" onClick={onLeave}>{t({ en: 'Back to the street', fr: 'Retour à la rue' })}</button>
          <article key={shown.slug}>
            <header className="room__top">
              <p className="room__kind">{t(shown.kind)}, {shown.year}</p>
              <h2 id="room-title" tabIndex={-1} style={{ '--chars': Math.max(...shown.title.split(' ').map((word) => word.length)) } as CSSProperties}>{shown.title}</h2>
              <p className="room__about">{t(shown.about)}</p>
              {(shown.link || shown.code) && (
                <p className="room__links">
                  {shown.link && <a className="button" href={shown.link} {...newTab} data-magnetic>{t({ en: 'Visit the site', fr: 'Voir le site' })}</a>}
                  {shown.code && <a className="button button--quiet" href={shown.code} {...newTab} data-magnetic>{t({ en: 'Read the code', fr: 'Lire le code' })}</a>}
                </p>
              )}
            </header>
            <Pictures project={shown} />
            {shown.reel && <Reel files={shown.reel.files} note={t(shown.reel.note)} title={shown.title} />}
            <div className="room__facts">
              <div>
                <h3>{t({ en: 'What’s inside', fr: 'Ce qu’il y a dedans' })}</h3>
                <ul className="room__did">{t(shown.did).map((item) => <li key={item}>{item}</li>)}</ul>
              </div>
              <div>
                <h3>{t({ en: 'Built with', fr: 'Fait avec' })}</h3>
                <p>{shown.tools.join(', ')}</p>
                {shown.status && (
                  <>
                    <h3>{t({ en: 'Where it stands', fr: 'Où ça en est' })}</h3>
                    <p>{t(shown.status)}</p>
                  </>
                )}
              </div>
            </div>
          </article>
          <a className="room__next" href={`#projects/${next.slug}`} onClick={goNext}>
            <span>{t({ en: 'Next door', fr: 'La porte d’à côté' })}</span>
            <strong>{next.title}</strong>
          </a>
        </>
      )}
    </dialog>
  );
}
