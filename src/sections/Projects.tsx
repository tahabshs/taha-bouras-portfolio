import { useEffect, useEffectEvent, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from 'react';
import { ArchGate } from '../components/ArchGate';
import { ProjectPage } from '../components/ProjectPage';
import { SceneCat } from '../components/SceneCat';
import { useWorld } from '../components/WorldProvider';
import { projectBySlug, projects, type Project } from '../content/projects';
import { useWalk, walkPosition } from '../lib/hooks';
import { t } from '../lib/i18n';
import { projectImage } from '../lib/images';
import { gsap, isImmersive, jumpToY, lockScroll, scrollToY } from '../lib/scroll';
import { stopAt } from '../world/walks';

const addressOf = (slug: string) => `#projects/${slug}`;
const projectInAddress = () => projectBySlug(/^#projects\/(.+)$/.exec(location.hash)?.[1] ?? '') ?? null;

interface SignProps {
  project: Project;
  number: number;
  isHere: boolean;
  onFocus: () => void;
  onEnter: () => void;
}

function Sign({ project, number, isHere, onFocus, onEnter }: SignProps) {
  const { slug, title, line, year, tools, link, pictures } = project;
  const picture = projectImage(pictures.door);
  const enter = (event: MouseEvent) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    onEnter();
  };
  return (
    <article className={`sign ${isHere ? 'is-here' : ''} ${picture ? '' : 'sign--ajar'}`} onFocus={onFocus}>
      <p className="sign__number" aria-hidden="true">{number}</p>
      <h3>{title}</h3>
      {/* Only the simple page shows this picture; in the street it hangs behind the door. */}
      {picture && <img className="sign__picture" src={picture} width="900" height="1125" alt="" loading="lazy" />}
      <p>{t(line)}</p>
      <p className="sign__tools">{[...tools.slice(0, 4), year].join(', ')}</p>
      <p className="sign__links">
        <a className="button" href={addressOf(slug)} onClick={enter} data-magnetic>
          {picture ? t({ en: 'Step inside', fr: 'Entrer' }) : t({ en: 'Peek inside', fr: 'Jeter un œil' })}
          <span className="sr-only">: {title}</span>
        </a>
        {link && <a className="link" href={link} target="_blank" rel="noreferrer">{t({ en: 'Live site', fr: 'Site en ligne' })}</a>}
      </p>
    </article>
  );
}

export function Projects() {
  const world = useWorld();
  const walk = useRef<HTMLDivElement>(null);
  const [door, setDoor] = useState(0);
  /** The project whose page is open. The address bar knows it too, so Back leaves the page. */
  const [open, setOpen] = useState<Project | null>(null);
  const walkIn = useRef<gsap.core.Tween>(null);

  useWalk(walk, (progress) => {
    const { position, nearest } = stopAt(progress, projects.length);
    const here = Math.abs(position - nearest) < 0.3 ? nearest : -1;
    if (here !== door) setDoor(here);
  });

  const doorstep = (index: number) => walkPosition(walk.current!, (index + 1) / projects.length);
  const visit = (index: number) => {
    if (!isImmersive() || !walk.current || door === index + 1) return;
    scrollToY(doorstep(index));
  };

  /** Moves the camera to a doorstep, or back into the street. */
  const step = (inside: number, seconds: number, then?: () => void) => {
    walkIn.current?.kill();
    const street = world?.street;
    if (!street || !isImmersive()) {
      then?.();
      return;
    }
    walkIn.current = gsap.to(street, { inside, duration: seconds, ease: 'power1.inOut' });
    if (then) gsap.delayedCall(seconds * 0.72, then);
  };

  const enter = (project: Project) => {
    // The visitor may leave through another door, so the browser must not scroll back to this one.
    history.scrollRestoration = 'manual';
    history.pushState({ room: true }, '', addressOf(project.slug));
    lockScroll(true);
    if (world?.street) world.street.entering = projects.indexOf(project);
    step(1, 1.1, () => setOpen(projectInAddress()));
  };
  const leave = () => {
    if (history.state?.room) history.back();
    else {
      history.replaceState(null, '', '#projects');
      setOpen(null);
    }
  };
  const next = (slug: string) => {
    history.replaceState(history.state, '', addressOf(slug));
    setOpen(projectBySlug(slug) ?? null);
  };

  // Back, Forward, a shared link or a typed address.
  const follow = useEffectEvent(() => {
    const project = projectInAddress();
    if (project) lockScroll(true);
    else if (!open) {
      lockScroll(false);
      step(0, 0.4);
    }
    setOpen(project);
  });
  useEffect(() => {
    if (projectInAddress()) void document.fonts.ready.then(() => requestAnimationFrame(follow));
    window.addEventListener('popstate', follow);
    return () => window.removeEventListener('popstate', follow);
  }, []);

  // While a room is open, the street outside waits at the same door.
  const wait = useEffectEvent((project: Project) => {
    const index = projects.indexOf(project);
    if (!isImmersive() || !walk.current) return;
    jumpToY(doorstep(index));
    if (world?.street) Object.assign(world.street, { entering: index, inside: 1 });
  });
  useEffect(() => {
    if (open) wait(open);
    else step(0, 1);
    // `step` reads the newest world by itself.
  }, [open]);

  const onClosed = () => {
    history.scrollRestoration = 'auto';
    lockScroll(false);
    if (!isImmersive()) return;
    walk.current?.querySelector<HTMLElement>('.sign.is-here .button')?.focus({ preventScroll: true });
  };

  const doorUnder = (event: MouseEvent<HTMLElement> | PointerEvent<HTMLElement>): number => {
    if (!world?.street || event.target !== event.currentTarget) return -1;
    world.stage.pointerTarget.set((event.clientX / window.innerWidth) * 2 - 1, 1 - (event.clientY / world.stage.renderer.domElement.clientHeight) * 2);
    if (world.street.touchesCat(world.stage.pointerTarget)) return -1;
    return world.street.pick(world.stage.pointerTarget);
  };
  const onPoint = (event: PointerEvent<HTMLElement>) => {
    if (!world?.street || event.pointerType !== 'mouse') return;
    const index = doorUnder(event);
    world.street.hovered = index;
    event.currentTarget.style.cursor = index >= 0 ? 'pointer' : '';
  };
  const onClick = (event: MouseEvent<HTMLElement>) => {
    const index = doorUnder(event);
    if (index < 0) return;
    if (door === index + 1) enter(projects[index]);
    else visit(index);
  };

  return (
    <section id="projects" className="projects zone" data-scene="street">
      <ArchGate wall="var(--chalk)" stones={['var(--saffron)', 'var(--zellige)']} title={t({ en: 'This way', fr: 'Par ici' })} titleColour="var(--clay-dark)" tone={['light', 'light']} />
      <div ref={walk} className="projects__walk" data-walk data-tone="light" data-plate="rgb(232 120 80 / 0.86)" style={{ '--doors': projects.length } as CSSProperties}>
        <div className="view" onPointerMove={onPoint} onClick={onClick}>
          <h2 className="projects__title">{t({ en: 'Projects', fr: 'Projets' })}</h2>
          <div className="projects__signs">
            {projects.map((project, i) => (
              <Sign key={project.slug} project={project} number={i + 1} isHere={door === i + 1} onFocus={() => visit(i)} onEnter={() => enter(project)} />
            ))}
          </div>
          <SceneCat scene="street" label={t({ en: 'Pet the cat in the street', fr: 'Caresser le chat de la rue' })} />
        </div>
      </div>
      <ProjectPage project={open} onLeave={leave} onNext={next} onClosed={onClosed} />
    </section>
  );
}
