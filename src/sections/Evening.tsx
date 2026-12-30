import { useRef, type ReactNode } from 'react';
import { ArabicName, ChessBoard, Island, LongRecord, MangaEyes } from '../components/EveningArt';
import { SectionEdge } from '../components/SectionEdge';
import { anime, chess, games, singers } from '../content/evening';
import { useScrollScene } from '../lib/hooks';
import { list, t } from '../lib/i18n';
import { gsap } from '../lib/scroll';

interface HourProps {
  name: string;
  time: string;
  title: string;
  tone: 'dark' | 'light';
  plate: string;
  children: ReactNode;
  art: ReactNode;
}

function Hour({ name, time, title, tone, plate, children, art }: HourProps) {
  return (
    <li className={`hour hour--${name}`} data-tone={tone} data-plate={plate}>
      {art}
      <div className="hour__text">
        <p className="hour__time">{time}</p>
        <h3>{title}</h3>
        {children}
      </div>
    </li>
  );
}

/** A free evening, hour by hour. It starts at dusk and ends in front of the bookcase. */
export function Evening() {
  const root = useRef<HTMLElement>(null);

  // Every hour slides over the one before it, and scrolling turns the record.
  useScrollScene(root, (element) => {
    const drive = (hour: string, target: string, from: gsap.TweenVars, to: gsap.TweenVars) => {
      const trigger = element.querySelector(hour);
      gsap.utils.toArray<HTMLElement>(`${hour} ${target}`, element).forEach((item, i) => {
        const way = i % 2 ? -1 : 1;
        const side = (vars: gsap.TweenVars) => ('xPercent' in vars ? { ...vars, xPercent: Number(vars.xPercent) * way } : vars);
        gsap.fromTo(item, side(from), { ...side(to), ease: 'none', scrollTrigger: { trigger, start: 'top bottom', end: 'bottom -100%', scrub: true } });
      });
    };
    drive('.hour--chess', '.board', { rotate: 9, y: 70 }, { rotate: -7, y: -50 });
    drive('.hour--music', '.record__disc', { rotate: -150 }, { rotate: 210 });
    drive('.hour--anime', '.titles__row', { xPercent: 6 }, { xPercent: -24 });
    drive('.hour--anime', '.panel', { x: 160 }, { x: -60 });
    drive('.hour--games', '.island__sun', { y: 170 }, { y: -40 });
  });

  return (
    <section ref={root} id="evening" className="evening">
      <SectionEdge shape="merlons" />
      <h2 className="evening__title" data-tone="light" data-plate="var(--clay-light)">{t({ en: 'A free evening', fr: 'Une soirée libre' })}</h2>
      <ol className="evening__hours">
        <Hour name="chess" time="20:00" title={t({ en: 'One quick chess game.', fr: 'Une petite partie d’échecs.' })} tone="light" plate="var(--clay-light)" art={<ChessBoard />}>
          <p>
            {t({
              en: `I’m at ${chess.rating} on Chess.com, looking for people to blame it on. In this one, the cat did not see the rook.`,
              fr: `Je suis à ${chess.rating} sur Chess.com, et je cherche des coupables. Dans cette partie, le chat n’a pas vu la tour.`,
            })}
          </p>
          <p><a className="link" href={chess.link} target="_blank" rel="noreferrer">{t({ en: `Challenge ${chess.user}`, fr: `Défier ${chess.user}` })}</a></p>
        </Hour>

        <Hour name="music" time="21:00" title={t({ en: 'One song.', fr: 'Une chanson.' })} tone="dark" plate="var(--clay-dark)" art={<><ArabicName /><LongRecord /></>}>
          <p>
            {t({
              en: `I listen to everything, but ${t(singers.first)} comes first. After her: ${t(singers.then)}.`,
              fr: `J’écoute de tout, mais ${t(singers.first)} passe avant. Après elle : ${t(singers.then)}.`,
            })}
          </p>
          <p className="hour__later"><strong>22:00</strong> {t({ en: 'Same song.', fr: 'Même chanson.' })}</p>
        </Hour>

        <Hour
          name="anime"
          time="23:00"
          title={t({ en: 'One episode.', fr: 'Un épisode.' })}
          tone="dark"
          plate="var(--night-lift)"
          art={
            <>
              <div className="titles">
                {anime.map((row) => <p key={row[0]} className="titles__row">{row.map((title) => <span key={title}>{title}</span>)}</p>)}
              </div>
              <MangaEyes />
            </>
          }
        >
          <p>{t({ en: 'I have lost count of the anime I’ve watched. Name one. The chance that I’ve seen it is 100%.', fr: 'J’ai arrêté de compter les animes que j’ai vus. Citez-en un. Il y a 100 % de chances que je l’aie vu.' })}</p>
        </Hour>

        <Hour name="games" time="02:00" title={games.favourite} tone="dark" plate="var(--night)" art={<Island />}>
          <p>{t({ en: 'The best game I have ever played. Just one more mission.', fr: 'Le meilleur jeu auquel j’ai joué. Encore une petite mission.' })}</p>
          <p>
            {t({
              en: `Also played, in no healthy order: ${list(games.others)}. I used to be a pro at Free Fire and I’m still dangerous at FIFA.`,
              fr: `Joués aussi, sans ordre raisonnable : ${list(games.others)}. J’étais joueur pro sur Free Fire et je reste dangereux à FIFA.`,
            })}
          </p>
          <p>{t({ en: 'It Takes Two and A Way Out need a second player. Applications are open.', fr: 'It Takes Two et A Way Out se jouent à deux. Les candidatures sont ouvertes.' })}</p>
        </Hour>
      </ol>
    </section>
  );
}
