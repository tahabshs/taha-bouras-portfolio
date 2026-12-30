import { sound, synth } from './audio';

/** Every cat on the page answers the same way. */
export function petCat(): void {
  if (sound.get() !== 'muted') synth.meow();
}
