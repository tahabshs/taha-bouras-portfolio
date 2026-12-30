import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from 'react';
import { ArchGate } from '../components/ArchGate';
import { SceneCat } from '../components/SceneCat';
import { useWorld } from '../components/WorldProvider';
import { books, READ, type Book } from '../content/books';
import { synth, whenAudible } from '../lib/audio';
import { useWalk, walkPosition } from '../lib/hooks';
import { t, type Text } from '../lib/i18n';
import { isImmersive, scrollToY } from '../lib/scroll';
import { bookAt, libraryOverview } from '../world/walks';

type Part = 'enter' | 'walk' | 'overview';

const shelves: Array<{ name: Text; from: number; list: Book[] }> = [
  { name: { en: 'Read', fr: 'Lus' }, from: 0, list: books.slice(0, READ) },
  { name: { en: 'Next', fr: 'À lire' }, from: READ, list: books.slice(READ) },
];

/** What a visitor reads next to an open book. */
function Note({ book }: { book: Book }) {
  const title = t(book.title);
  return (
    <div className="library__note">
      <p className="library__name" style={{ '--chars': Math.max(...title.split(' ').map((word) => word.length), 9) } as CSSProperties}>{title}</p>
      <p className="library__author">{book.author}</p>
      <p className="library__line">{t(book.line)}</p>
    </div>
  );
}

/** 3 am. Seven books come off the shelf one by one, then the visitor may take any of them. */
export function Library() {
  const world = useWorld();
  const walk = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(-1);
  const [part, setPart] = useState<Part>('enter');
  const [chosen, setChosen] = useState(-1);

  const desk = useRef<HTMLDivElement>(null);
  const putBack = useRef<HTMLButtonElement>(null);
  /** The list button that should have focus again once its book is back on the shelf. */
  const origin = useRef(-1);

  // Taking a book hides the list, so the focus follows the visitor to the book and back.
  useEffect(() => {
    if (origin.current < 0) return;
    if (chosen >= 0) {
      putBack.current?.focus({ preventScroll: true });
      return;
    }
    desk.current?.querySelectorAll('button')[origin.current]?.focus({ preventScroll: true });
    origin.current = -1;
  }, [chosen]);

  const choose = (index: number, fromList = false) => {
    const next = index === chosen ? -1 : index;
    if (fromList) origin.current = index;
    setChosen(next);
    if (world?.library) world.library.chosen = next;
    whenAudible(() => synth.page());
  };

  useWalk(walk, (value) => {
    const next = bookAt(value, READ);
    const nextPart: Part = libraryOverview(value) > 0.5 ? 'overview' : next < 0 ? 'enter' : 'walk';
    if (next !== current) {
      setCurrent(next);
      if (next >= 0 && nextPart === 'walk') whenAudible(() => synth.page());
    }
    if (nextPart === part) return;
    setPart(nextPart);
    origin.current = -1;
    setChosen(-1);
    if (world?.library) Object.assign(world.library, { chosen: -1, hovered: -1 });
  });

  const placeOf = (event: PointerEvent | MouseEvent) => ({
    x: (event.clientX / window.innerWidth) * 2 - 1,
    y: 1 - (event.clientY / world!.stage.renderer.domElement.clientHeight) * 2,
  });
  const onMove = (event: PointerEvent<HTMLElement>) => {
    const library = world?.library;
    if (!library || part !== 'overview' || event.pointerType !== 'mouse') return;
    const free = event.target === event.currentTarget;
    const here = placeOf(event);
    const holding = free && library.isHolding(here);
    library.hovered = free && !holding ? library.pick(here) : -1;
    event.currentTarget.style.cursor = holding || library.hovered >= 0 ? 'pointer' : '';
  };
  const onClick = (event: MouseEvent<HTMLElement>) => {
    const library = world?.library;
    if (!library || part !== 'overview' || event.target !== event.currentTarget) return;
    const here = placeOf(event);
    if (library.touchesCat(here) && !library.isHolding(here)) return;
    const index = library.isHolding(here) ? chosen : library.pick(here);
    if (index >= 0) choose(index);
    else if (chosen >= 0) choose(chosen);
  };
  const hover = (index: number) => {
    if (world?.library) world.library.hovered = index;
  };
  const showAll = () => {
    if (isImmersive() && walk.current && part !== 'overview') scrollToY(walkPosition(walk.current, 0.98));
  };

  return (
    <section id="library" className={`library zone is-${part} ${chosen >= 0 ? 'is-reading' : ''}`} data-scene="library">
      <ArchGate wall="var(--night)" stones={['var(--saffron)', '#2f7597']} title="03:00" titleColour="var(--saffron)" tone={['dark', 'dark']} />
      <div ref={walk} className="library__walk" data-walk data-tone="dark" data-plate="rgb(8 32 48 / 0.66)">
        <div className="view" onPointerMove={onMove} onClick={onClick}>
          <header className="library__intro">
            <h2>{t({ en: 'Can’t sleep. Philosophy it is.', fr: 'Pas sommeil. Va pour la philo.' })}</h2>
            <p>{t({ en: 'Books that changed how I think, and the ones waiting for their turn. The cat is the librarian.', fr: 'Les livres qui ont changé ma façon de penser, et ceux qui attendent leur tour. Le chat est bibliothécaire.' })}</p>
          </header>

          <div className="library__now" aria-hidden="true">{current >= 0 && <Note key={current} book={books[current]} />}</div>

          <div ref={desk} className="library__desk">
            <p className="library__prompt">{t({ en: 'Take one.', fr: 'Servez-vous.' })}</p>
            {shelves.map(({ name, from, list }) => (
              <div key={from} className="library__shelf">
                <h3>{t(name)}</h3>
                <ul>
                  {list.map((book, i) => {
                    const index = from + i;
                    return (
                      <li key={book.id}>
                        <button
                          type="button"
                          aria-pressed={chosen === index}
                          onClick={() => choose(index, true)}
                          onPointerEnter={() => hover(index)}
                          onPointerLeave={() => hover(-1)}
                          onFocus={showAll}
                        >
                          {t(book.title)}
                        </button>
                        <span className="library__detail"><strong>{book.author}.</strong> {t(book.line)}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
          <div className="library__open" role="status">
            {chosen >= 0 && (
              <>
                <Note key={chosen} book={books[chosen]} />
                <button ref={putBack} type="button" className="button button--quiet" onClick={() => choose(chosen)}>{t({ en: 'Put it back', fr: 'Le reposer' })}</button>
              </>
            )}
          </div>
          <SceneCat scene="library" label={t({ en: 'Pet the librarian', fr: 'Caresser le bibliothécaire' })} />
        </div>
      </div>
    </section>
  );
}
