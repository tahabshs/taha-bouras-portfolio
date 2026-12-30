import { beatsPerMinute, moonlight } from '../content/moonlight';
import type { World } from '../world/world';
import { synth } from './audio';
import { gsap } from './scroll';

const LOWEST = 48;
const HIGHEST = 72;

/** The two octaves on screen are fewer than the piece needs, so far notes move to the nearest octave. */
function visibleKey(midi: number): number {
  let key = midi;
  while (key < LOWEST) key += 12;
  while (key > HIGHEST) key -= 12;
  return key;
}

/** Plays the opening bars of the Moonlight Sonata. Returns a function that stops it. */
export function playMoonlight(world: World | null, onEnd: () => void): () => void {
  const beat = 60 / beatsPerMinute;
  const recital = gsap.timeline({ onComplete: onEnd });
  for (const { at, midi, velocity } of moonlight) {
    recital.call(
      () => {
        synth.piano(midi, velocity);
        world?.piano?.press(visibleKey(midi), beat * 0.3);
      },
      undefined,
      at * beat + 0.15,
    );
  }
  recital.set({}, {}, '+=2.5');
  return () => recital.kill();
}
