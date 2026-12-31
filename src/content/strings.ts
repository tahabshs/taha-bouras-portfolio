import type { Text } from '../lib/i18n';

export interface GuitarString {
  /** The open note: E A D G B E. */
  midi: number;
  name: Text;
  line: Text;
}

/** Six strings, six things that are not work. Lowest note first. */
export const strings: GuitarString[] = [
  {
    midi: 40,
    name: { en: 'Music', fr: 'Musique' },
    line: {
      en: 'Guitar since 2021, and piano. Next goal: the third movement of the Moonlight Sonata. It has a lot of notes.',
      fr: 'La guitare depuis 2021, et le piano. Prochain objectif : le troisième mouvement de la Sonate au clair de lune. Il y a beaucoup de notes.',
    },
  },
  {
    midi: 45,
    name: { en: 'Chess', fr: 'Échecs' },
    line: { en: 'The only sport where sitting still counts. I am tahaotaku3 on Chess.com, and rematches are welcome.', fr: 'Le seul sport où rester assis compte. Je suis tahaotaku3 sur Chess.com, et les revanches sont les bienvenues.' },
  },
  {
    midi: 50,
    name: { en: 'Gym', fr: 'Muscu' },
    line: { en: 'Heavier than a laptop. Good for the back that carries one.', fr: 'Plus lourd qu’un ordinateur. Bon pour le dos qui en porte un.' },
  },
  {
    midi: 55,
    name: { en: 'Books', fr: 'Livres' },
    line: { en: 'Philosophy, mostly, and Camus above everyone. The bookcase is a little further down.', fr: 'Surtout de la philosophie, et Camus avant tout le monde. La bibliothèque est un peu plus bas.' },
  },
  {
    midi: 59,
    name: { en: 'Video editing', fr: 'Montage' },
    line: { en: 'Cuts, timing, sound. Like code, the best part is what you delete.', fr: 'Des coupes, du rythme, du son. Comme le code : le meilleur, c’est ce qu’on supprime.' },
  },
  {
    midi: 64,
    name: { en: 'Games and anime', fr: 'Jeux et animes' },
    line: { en: 'Long stories and big maps. “One more episode” is not a unit of time.', fr: 'De longues histoires et de grandes cartes. « Encore un épisode » n’est pas une unité de temps.' },
  },
];

export interface Chord {
  name: string;
  /** Fret for each string, lowest first. -1 means the string stays silent. */
  frets: number[];
}

/** Four chords, enough for a surprising number of songs. */
export const chords: Chord[] = [
  { name: 'Em', frets: [0, 2, 2, 0, 0, 0] },
  { name: 'C', frets: [-1, 3, 2, 0, 1, 0] },
  { name: 'G', frets: [3, 2, 0, 0, 0, 3] },
  { name: 'D', frets: [-1, -1, 0, 2, 3, 2] },
];
