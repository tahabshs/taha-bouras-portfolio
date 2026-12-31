import type { Text } from '../lib/i18n';

export type CoverArt =
  | 'sun' | 'boulder' | 'beetle' | 'moustache' | 'column' | 'barbell' | 'atoms'
  | 'dunes' | 'road' | 'towers' | 'letter' | 'window' | 'rat' | 'summit' | 'lamp';

export interface Book {
  id: string;
  title: Text;
  author: string;
  /** Said when the book comes off the shelf. */
  line: Text;
  /** `read` stands on the shelf the page walks along, `next` waits below it. */
  shelf: 'read' | 'next';
  cloth: string;
  ink: string;
  art: CoverArt;
}

const same = (title: string): Text => ({ en: title, fr: title });

/** The favourite first. Once a book is finished, change its `shelf` from `next` to `read`. */
const collection: Book[] = [
  {
    id: 'the-stranger',
    title: { en: 'The Stranger', fr: 'L’Étranger' },
    author: 'Albert Camus',
    line: { en: 'My favourite. It changed the way I look at the world. And at very sunny beaches.', fr: 'Mon préféré. Il a changé ma façon de voir le monde. Et les plages très ensoleillées.' },
    shelf: 'read', cloth: '#ffbe3d', ink: '#04100f', art: 'sun',
  },
  {
    id: 'the-myth-of-sisyphus',
    title: { en: 'The Myth of Sisyphus', fr: 'Le Mythe de Sisyphe' },
    author: 'Albert Camus',
    line: { en: 'A man pushes a rock uphill, it rolls back, he starts again. A very accurate book about debugging.', fr: 'Un homme pousse un rocher, le rocher redescend, il recommence. Un livre très juste sur le débogage.' },
    shelf: 'read', cloth: '#c5d7e0', ink: '#0b2c33', art: 'boulder',
  },
  {
    id: 'the-metamorphosis',
    title: { en: 'The Metamorphosis', fr: 'La Métamorphose' },
    author: 'Franz Kafka',
    line: { en: 'He wakes up as a giant bug and still worries about being late for work.', fr: 'Il se réveille en insecte géant et s’inquiète quand même d’être en retard au travail.' },
    shelf: 'read', cloth: '#0e6b57', ink: '#f1f6f3', art: 'beetle',
  },
  {
    id: 'ecce-homo',
    title: same('Ecce Homo'),
    author: 'Friedrich Nietzsche',
    line: { en: 'It has a chapter called “Why I Am So Clever”. I kept this portfolio more modest.', fr: 'Un chapitre s’appelle « Pourquoi je suis si avisé ». Ce portfolio est resté plus modeste.' },
    shelf: 'read', cloth: '#93402d', ink: '#f6dcc0', art: 'moustache',
  },
  {
    id: 'meditations',
    title: { en: 'Meditations', fr: 'Pensées pour moi-même' },
    author: 'Marcus Aurelius',
    line: { en: 'Notes a Roman emperor wrote for himself. No followers, no likes, still being read.', fr: 'Les notes qu’un empereur romain écrivait pour lui-même. Zéro abonné, zéro like, toujours lu.' },
    shelf: 'read', cloth: '#dfe3d6', ink: '#93402d', art: 'column',
  },
  {
    id: 'cant-hurt-me',
    title: same('Can’t Hurt Me'),
    author: 'David Goggins',
    line: { en: 'Master your mind, says the cover. Hard to read lying down, you start to feel judged.', fr: 'Maîtrise ton esprit, dit la couverture. Difficile à lire allongé, on se sent vite jugé.' },
    shelf: 'read', cloth: '#142b2b', ink: '#ff9147', art: 'barbell',
  },
  {
    id: 'atomic-habits',
    title: same('Atomic Habits'),
    author: 'James Clear',
    line: { en: 'Get one percent better every day. Some days get rounded down.', fr: 'S’améliorer d’un pour cent par jour. Certains jours sont arrondis à l’inférieur.' },
    shelf: 'read', cloth: '#d9724e', ink: '#fff4e4', art: 'atoms',
  },

  {
    id: 'the-muqaddimah',
    title: { en: 'The Muqaddimah', fr: 'La Muqaddima' },
    author: 'Ibn Khaldun',
    line: { en: 'History explained in 1377, by someone who had seen most of it go wrong.', fr: 'L’histoire expliquée en 1377, par quelqu’un qui l’avait vue mal tourner de près.' },
    shelf: 'next', cloth: '#e0b06a', ink: '#3a1c10', art: 'dunes',
  },
  {
    id: 'the-silk-roads',
    title: { en: 'The Silk Roads', fr: 'Les Routes de la soie' },
    author: 'Peter Frankopan',
    line: { en: 'World history with the middle of the map in the middle.', fr: 'L’histoire du monde, avec le milieu de la carte au milieu.' },
    shelf: 'next', cloth: '#a63d40', ink: '#ffe3b0', art: 'road',
  },
  {
    id: 'the-crusades-through-arab-eyes',
    title: { en: 'The Crusades Through Arab Eyes', fr: 'Les Croisades vues par les Arabes' },
    author: 'Amin Maalouf',
    line: { en: 'The same story, told from the other side of the wall.', fr: 'La même histoire, racontée de l’autre côté du mur.' },
    shelf: 'next', cloth: '#1f6b62', ink: '#ffd98a', art: 'towers',
  },
  {
    id: 'letters-from-a-stoic',
    title: { en: 'Letters from a Stoic', fr: 'Lettres à Lucilius' },
    author: 'Seneca',
    line: { en: 'Good advice by post. Two thousand years old, no reply needed.', fr: 'De bons conseils par courrier. Deux mille ans, et toujours pas besoin de répondre.' },
    shelf: 'next', cloth: '#e2d3b8', ink: '#0e6b57', art: 'letter',
  },
  {
    id: 'mans-search-for-meaning',
    title: { en: 'Man’s Search for Meaning', fr: 'Découvrir un sens à sa vie' },
    author: 'Viktor Frankl',
    line: { en: 'The one people hand you with a “trust me”.', fr: 'Celui qu’on vous tend en disant « faites-moi confiance ».' },
    shelf: 'next', cloth: '#35637a', ink: '#f1f6f3', art: 'window',
  },
  {
    id: 'the-plague',
    title: { en: 'The Plague', fr: 'La Peste' },
    author: 'Albert Camus',
    line: { en: 'More Camus. The cat likes the first chapter: it has rats.', fr: 'Encore Camus. Le chat aime bien le premier chapitre : il y a des rats.' },
    shelf: 'next', cloth: '#0a1f1f', ink: '#c5d7e0', art: 'rat',
  },
  {
    id: 'thus-spoke-zarathustra',
    title: { en: 'Thus Spoke Zarathustra', fr: 'Ainsi parlait Zarathoustra' },
    author: 'Friedrich Nietzsche',
    line: { en: 'A man comes down from a mountain to explain things. Bring snacks.', fr: 'Un homme descend de sa montagne pour expliquer des choses. Prévoir un goûter.' },
    shelf: 'next', cloth: '#efa57f', ink: '#4a160c', art: 'summit',
  },
  {
    id: 'deep-work',
    title: same('Deep Work'),
    author: 'Cal Newport',
    line: { en: 'How to concentrate. It has to come before “one more episode”.', fr: 'Comment se concentrer. À lire avant « encore un épisode ».' },
    shelf: 'next', cloth: '#7f9f76', ink: '#0c211c', art: 'lamp',
  },
];

/** The books in the order they stand: the ones that have been read, then the ones waiting. */
export const books: Book[] = [...collection.filter(({ shelf }) => shelf === 'read'), ...collection.filter(({ shelf }) => shelf === 'next')];

/** How many books the page walks past, one by one. */
export const READ = books.filter(({ shelf }) => shelf === 'read').length;
