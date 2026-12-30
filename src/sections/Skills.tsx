import { useEffect, useEffectEvent, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { ArchGate } from '../components/ArchGate';
import { SceneCat } from '../components/SceneCat';
import { useWorld } from '../components/WorldProvider';
import { projectBySlug, shortTitle, type Project } from '../content/projects';
import { code, FRONT, proof, skillName, skills, type Skill } from '../content/skills';
import { onRequest, sound, synth, toggleSound, whenAudible } from '../lib/audio';
import { useWalk, walkPosition } from '../lib/hooks';
import { list, t } from '../lib/i18n';
import { midiOf, midiOfCode } from '../lib/keyboard';
import { playMoonlight } from '../lib/recital';
import { isImmersive, scrollToY } from '../lib/scroll';
import { useStore } from '../lib/store';
import { keyAt, pianoOverview } from '../world/walks';

type Part = 'enter' | 'walk' | 'overview';

const kindOf = (index: number) => (index < FRONT ? 'is-front' : index < code.length ? 'is-server' : 'is-tool');

/** Where a skill was used. Facts instead of a grade. */
function usage({ projects, certificates, note }: Skill): string {
  const names = projects.map(projectBySlug).filter((project): project is Project => project !== undefined).map(shortTitle);
  const count = certificates.length;
  return [
    names.length > 0 && t({ en: `Used in ${list(names)}.`, fr: `Utilisé dans ${list(names)}.` }),
    note && t(note),
    count === 1 && t({ en: 'One certificate.', fr: 'Un certificat.' }),
    count > 1 && t({ en: `${count} certificates.`, fr: `${count} certificats.` }),
  ].filter(Boolean).join(' ');
}

export function Skills() {
  const world = useWorld();
  const walk = useRef<HTMLDivElement>(null);
  const names = useRef<HTMLUListElement>(null);
  const [current, setCurrent] = useState(-1);
  const [touched, setTouched] = useState(-1);
  const [part, setPart] = useState<Part>('enter');
  const [recital, setRecital] = useState<(() => void) | null>(null);
  const soundState = useStore(sound);

  useWalk(walk, (value) => {
    const key = keyAt(value, code.length);
    const nextPart: Part = pianoOverview(value) > 0.5 ? 'overview' : key < 0 ? 'enter' : 'walk';
    if (key !== current) {
      setCurrent(key);
      if (key >= 0 && nextPart === 'walk') whenAudible(() => synth.piano(midiOf(key), 0.6));
    }
    if (nextPart !== part) {
      setPart(nextPart);
      setTouched(-1);
    }
  });

  const play = (midi: number) => {
    onRequest(() => synth.piano(midi, 0.75));
    world?.piano?.press(midi);
    setTouched(skills.findIndex((_, i) => midiOf(i) === midi));
  };

  // The names above the columns are page text that follows the 3D picture.
  useEffect(() => {
    if (!world) return;
    return world.onFrame((id) => {
      const { piano } = world;
      if (id !== 'piano' || !piano || !names.current) return;
      const amount = Math.max(0, piano.overview * 2.5 - 1.5);
      names.current.style.opacity = String(amount);
      if (amount === 0) return;
      const { innerWidth: width } = window;
      const height = world.stage.renderer.domElement.clientHeight;
      [...names.current.children].forEach((item, i) => {
        const { x, y } = piano.anchor(i);
        (item as HTMLElement).style.transform = `translate3d(${((x + 1) / 2) * width}px, ${((1 - y) / 2) * height}px, 0)`;
      });
    });
  }, [world]);

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    const { target, repeat, ctrlKey, metaKey, altKey } = event;
    if (part !== 'overview' || repeat || ctrlKey || metaKey || altKey || document.querySelector('dialog[open]')) return;
    if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) return;
    const { bottom } = walk.current!.getBoundingClientRect();
    if (bottom < window.innerHeight * 0.4) return;
    const midi = midiOfCode(event.code);
    if (midi) play(midi);
  });
  useEffect(() => {
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => () => recital?.(), [recital]);
  useEffect(() => {
    if (soundState === 'muted') setRecital(null);
  }, [soundState]);

  const at = (event: PointerEvent) => {
    world!.stage.pointerTarget.set((event.clientX / window.innerWidth) * 2 - 1, 1 - (event.clientY / world!.stage.renderer.domElement.clientHeight) * 2);
    return world!.piano?.pick(world!.stage.pointerTarget) ?? null;
  };
  const onPoint = (event: PointerEvent<HTMLElement>) => {
    if (!world?.piano || event.pointerType !== 'mouse') return;
    const key = event.target === event.currentTarget ? at(event) : null;
    world.piano.hovered = key?.skill ?? -1;
    if (key && part === 'overview') setTouched(key.skill);
    event.currentTarget.style.cursor = key ? 'pointer' : '';
  };
  const onPress = (event: PointerEvent<HTMLElement>) => {
    if (!world?.piano || event.target !== event.currentTarget) return;
    if (world.piano.touchesCat(world.stage.pointerTarget)) return;
    const key = at(event);
    if (key) play(key.midi);
  };

  const showAll = (index: number) => {
    setTouched(index);
    if (isImmersive() && walk.current && part !== 'overview') scrollToY(walkPosition(walk.current, 0.97));
  };

  const toggleRecital = () => {
    if (recital) {
      setRecital(null);
      return;
    }
    sound.set('on');
    synth.unlock();
    const stop = playMoonlight(world, () => setRecital(null));
    setRecital(() => stop);
  };

  return (
    <section id="skills" className={`skills zone is-${part}`} data-scene="piano">
      <ArchGate wall="var(--powder)" stones={['var(--clay-light)', 'var(--zellige)']} title={t({ en: 'Skills', fr: 'Compétences' })} titleColour="var(--ink)" tone={['light', 'dark']} />
      <div ref={walk} className="skills__walk" data-walk data-tone="dark" data-plate="rgb(6 32 31 / 0.6)">
        <div className="view" onPointerMove={onPoint} onPointerDown={onPress}>
          <header className="skills__intro">
            <h2>{t({ en: 'Skills', fr: 'Compétences' })}</h2>
            <p>
              {t({
                en: 'White keys are code, black keys are tools. The more I’ve used something, the more light it gets.',
                fr: 'Les touches blanches, c’est le code. Les noires, les outils. Plus je m’en suis servi, plus il y a de lumière.',
              })}
            </p>
            <button type="button" className="button button--quiet" onClick={toggleSound} aria-pressed={soundState === 'on'}>
              {soundState === 'on' ? t({ en: 'The sound is on', fr: 'Le son est activé' }) : t({ en: 'Turn the sound on', fr: 'Activer le son' })}
            </button>
          </header>

          <div className="skills__now" aria-hidden="true">
            {current >= 0 && (
              <div key={current} className={kindOf(current)}>
                <p className="skills__name" style={{ '--chars': skillName(code[current]).length } as CSSProperties}>{skillName(code[current])}</p>
                <p className="skills__usage">{usage(code[current])}</p>
              </div>
            )}
          </div>

          <div className="skills__finale">
            <div className={`skills__touched ${touched >= 0 ? kindOf(touched) : ''}`} aria-hidden="true">
              <p className="skills__prompt">{touched < 0 ? t({ en: 'Press any key.', fr: 'Jouez une touche.' }) : skillName(skills[touched])}</p>
              <p className={`skills__usage ${touched < 0 ? 'for-keys' : ''}`}>
                {touched < 0 ? t({ en: 'Your computer keyboard works too, from A to L.', fr: 'Le clavier de votre ordinateur marche aussi.' }) : usage(skills[touched])}
              </p>
            </div>
            <button type="button" className="button" onClick={toggleRecital} data-magnetic>
              {recital ? t({ en: 'Stop the music', fr: 'Arrêter la musique' }) : t({ en: 'Play the Moonlight Sonata', fr: 'Jouer la Sonate au clair de lune' })}
            </button>
          </div>

          <ul ref={names} className="keys">
            {skills.map((skill, i) => (
              <li key={skill.name} className={kindOf(i)} style={{ '--proof': proof(skill) } as CSSProperties}>
                <button type="button" onClick={() => play(midiOf(i))} onFocus={() => showAll(i)}>
                  {skillName(skill)}
                </button>
                <span className="keys__usage">{usage(skill)}</span>
              </li>
            ))}
          </ul>
          <SceneCat scene="piano" label={t({ en: 'Pet the cat on the piano', fr: 'Caresser le chat du piano' })} />
        </div>
      </div>
    </section>
  );
}
