import { useEffect, useEffectEvent, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { ArchGate } from '../components/ArchGate';
import { SceneCat } from '../components/SceneCat';
import { useWorld } from '../components/WorldProvider';
import { chords, strings, type Chord } from '../content/strings';
import { onRequest, sound, synth, whenAudible } from '../lib/audio';
import { useWalk, walkPosition } from '../lib/hooks';
import { t } from '../lib/i18n';
import { LONGEST_RIFF, RiffRecorder, type Note } from '../lib/riff';
import { isImmersive, scrollToY } from '../lib/scroll';
import { useStore } from '../lib/store';
import { guitarOverview, stringAt } from '../world/walks';

type Part = 'enter' | 'walk' | 'overview';
type Tape = 'idle' | 'recording' | 'playing';
/** Seconds between two strings when the Strum button plays all six. */
const STRUM_GAP = 0.045;

/** Six strings, six sides of Taha. At the end the visitor gets the guitar. */
export function Guitar() {
  const world = useWorld();
  const walk = useRef<HTMLDivElement>(null);
  const names = useRef<HTMLUListElement>(null);
  const before = useRef<{ x: number; y: number } | null>(null);
  const [recorder] = useState(() => new RiffRecorder());
  const [current, setCurrent] = useState(-1);
  const [part, setPart] = useState<Part>('enter');
  const [chord, setChord] = useState<Chord | null>(null);
  const [tape, setTape] = useState<Tape>('idle');
  const [riff, setRiff] = useState<Note[]>([]);
  const soundState = useStore(sound);

  /** The note a string gives with the chosen chord, or null when the hand mutes it. */
  const noteOf = (index: number): number | null => {
    const fret = chord?.frets[index] ?? 0;
    return fret < 0 ? null : strings[index].midi + fret;
  };

  const sing = (index: number, velocity: number, ask: typeof onRequest, delay = 0) => {
    const midi = noteOf(index);
    if (midi === null) return;
    ask(() => synth.guitar(midi, velocity, delay));
    if (delay > 0) window.setTimeout(() => world?.guitar?.pluck(index, velocity), delay * 1000);
    else world?.guitar?.pluck(index, velocity);
    if (tape === 'recording') recorder.add(index, midi, velocity, delay);
  };

  useWalk(walk, (value) => {
    const next = stringAt(value, strings.length);
    const nextPart: Part = guitarOverview(value) > 0.5 ? 'overview' : next < 0 ? 'enter' : 'walk';
    if (next !== current) {
      setCurrent(next);
      if (next >= 0 && nextPart === 'walk') whenAudible(() => synth.guitar(strings[next].midi, 0.7));
    }
    if (nextPart !== part) setPart(nextPart);
  });

  useEffect(() => {
    if (!world) return;
    return world.onFrame((id) => {
      const { guitar } = world;
      if (id !== 'guitar' || !guitar || !names.current) return;
      const amount = Math.max(0, guitar.overview * 2.5 - 1.5);
      names.current.style.opacity = String(amount);
      if (amount === 0) return;
      const height = world.stage.renderer.domElement.clientHeight;
      [...names.current.children].forEach((item, i) => {
        const { x, y } = guitar.anchor(i);
        (item as HTMLElement).style.transform = `translate3d(${((x + 1) / 2) * window.innerWidth}px, ${((1 - y) / 2) * height}px, 0)`;
      });
    });
  }, [world]);

  const placeOf = (event: PointerEvent) => ({
    x: (event.clientX / window.innerWidth) * 2 - 1,
    y: 1 - (event.clientY / world!.stage.renderer.domElement.clientHeight) * 2,
  });
  const onMove = (event: PointerEvent<HTMLElement>) => {
    const guitar = world?.guitar;
    if (!guitar || part !== 'overview') return;
    const here = placeOf(event);
    const last = before.current;
    before.current = here;
    if (event.pointerType === 'mouse') {
      guitar.hovered = guitar.pick(here);
      event.currentTarget.style.cursor = event.target === event.currentTarget && guitar.hovered >= 0 ? 'pointer' : '';
    }
    if (!last) return;
    const velocity = Math.min(1, 0.35 + Math.hypot(here.x - last.x, here.y - last.y) * 2.2);
    // A mouse only needs to pass over the strings. Sound still waits until somebody asked for it.
    const ask = event.buttons > 0 ? onRequest : whenAudible;
    for (const index of guitar.crossed(last, here)) sing(index, velocity, ask);
  };
  const onDown = (event: PointerEvent<HTMLElement>) => {
    const guitar = world?.guitar;
    if (!guitar || part !== 'overview' || event.target !== event.currentTarget) return;
    const here = placeOf(event);
    before.current = here;
    if (guitar.touchesCat(here)) return;
    onRequest(() => synth.unlock());
    const index = guitar.pick(here);
    if (index >= 0) sing(index, 0.75, onRequest);
  };
  const onUp = (event: PointerEvent) => {
    if (event.pointerType === 'mouse') return;
    before.current = null;
    // Phones only allow sound after a finger has left the glass once.
    whenAudible(() => synth.unlock());
  };
  const onLeave = () => {
    before.current = null;
    if (world?.guitar) world.guitar.hovered = -1;
  };

  const strum = () => strings.forEach((_, i) => sing(i, 0.62, onRequest, i * STRUM_GAP));

  const stopTape = () => {
    if (tape === 'recording') setRiff(recorder.finish());
    recorder.stop();
    setTape('idle');
  };
  const record = () => {
    if (tape === 'recording') {
      stopTape();
      return;
    }
    recorder.stop();
    onRequest(() => synth.unlock());
    recorder.start();
    setTape('recording');
  };
  const playBack = () => {
    if (tape === 'playing') {
      stopTape();
      return;
    }
    sound.set('on');
    setTape('playing');
    recorder.play(riff, ({ string, velocity }) => world?.guitar?.pluck(string, velocity), () => setTape('idle'));
  };
  const endTape = useEffectEvent(stopTape);
  useEffect(() => {
    if (tape !== 'recording') return;
    const timer = window.setTimeout(endTape, LONGEST_RIFF * 1000);
    return () => window.clearTimeout(timer);
  }, [tape]);
  useEffect(() => () => recorder.stop(), [recorder]);
  useEffect(() => {
    if (soundState === 'muted' && tape === 'playing') endTape();
  }, [soundState, tape]);

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    const { target, repeat, ctrlKey, metaKey, altKey, key } = event;
    if (part !== 'overview' || repeat || ctrlKey || metaKey || altKey || document.querySelector('dialog[open]')) return;
    if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) return;
    if (walk.current!.getBoundingClientRect().bottom < window.innerHeight * 0.4) return;
    const index = Number(key) - 1;
    if (index >= 0 && index < strings.length) sing(index, 0.75, onRequest);
  });
  useEffect(() => {
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const showAll = () => {
    if (isImmersive() && walk.current && part !== 'overview') scrollToY(walkPosition(walk.current, 0.97));
  };

  return (
    <section id="guitar" className={`guitar zone is-${part}`} data-scene="guitar">
      <ArchGate wall="var(--powder)" stones={['var(--clay-light)', 'var(--zellige)']} title={t({ en: 'After the code', fr: 'Après le code' })} titleColour="var(--ink)" tone={['light', 'dark']} />
      <div ref={walk} className="guitar__walk" data-walk data-tone="dark" data-plate="rgb(6 32 31 / 0.6)">
        <div className="view" onPointerMove={onMove} onPointerDown={onDown} onPointerUp={onUp} onPointerCancel={onUp} onPointerLeave={onLeave}>
          <header className="guitar__intro">
            <h2>{t({ en: 'When I’m not coding', fr: 'Quand je ne code pas' })}</h2>
            <p>{t({ en: 'Six strings, six things I do when the laptop is closed. The cat came with the guitar.', fr: 'Six cordes, six choses que je fais quand l’ordinateur est fermé. Le chat était livré avec la guitare.' })}</p>
          </header>

          <div className="guitar__now" aria-hidden="true">
            {current >= 0 && (
              <div key={current}>
                <p className="guitar__name" style={{ '--chars': t(strings[current].name).length } as CSSProperties}>{t(strings[current].name)}</p>
                <p className="guitar__line">{t(strings[current].line)}</p>
              </div>
            )}
          </div>

          <ul ref={names} className="strings">
            {strings.map(({ midi, name, line }, i) => (
              <li key={midi}>
                <button type="button" onClick={() => sing(i, 0.75, onRequest)} onFocus={showAll}>{t(name)}</button>
                <span className="strings__line">{t(line)}</span>
              </li>
            ))}
          </ul>

          <div className="guitar__turn">
            <p className="guitar__prompt">{t({ en: 'Your turn.', fr: 'À vous.' })}</p>
          </div>
          <div className="guitar__desk">
            <p className="guitar__how">{t({ en: 'Drag across the strings', fr: 'Glissez sur les cordes' })}<span className="for-keys">{t({ en: ', or press 1 to 6', fr: ', ou tapez de 1 à 6' })}</span>.</p>
            <div className="guitar__chords" role="group" aria-label={t({ en: 'Chord', fr: 'Accord' })}>
              {[null, ...chords].map((option) => (
                <button key={option?.name ?? 'open'} type="button" aria-pressed={chord === option} onClick={() => setChord(option)}>
                  {option?.name ?? t({ en: 'Open', fr: 'À vide' })}
                </button>
              ))}
            </div>
            <button type="button" className="button" onClick={strum} data-magnetic>{t({ en: 'Strum', fr: 'Gratter' })}</button>
            <button type="button" className={`button button--quiet guitar__record is-${tape}`} onClick={record}>
              {tape === 'recording' ? t({ en: 'Stop', fr: 'Arrêter' }) : t({ en: 'Record', fr: 'Enregistrer' })}
            </button>
            {riff.length > 0 && tape !== 'recording' && (
              <button type="button" className="button button--quiet" onClick={playBack}>
                {tape === 'playing' ? t({ en: 'Stop', fr: 'Arrêter' }) : t({ en: 'Play it back', fr: 'Réécouter' })}
              </button>
            )}
            <span className="sr-only" role="status">{tape === 'recording' ? t({ en: 'Recording', fr: 'Enregistrement en cours' }) : ''}</span>
          </div>
          <SceneCat scene="guitar" label={t({ en: 'Pet the cat in the guitar', fr: 'Caresser le chat dans la guitare' })} />
        </div>
      </div>
    </section>
  );
}
