import type { Text } from '../lib/i18n';

export interface Question {
  ask: Text;
  /** Where the question led. */
  found: Text;
}

/** One question leads to the next. The last one never gets a full answer. */
export const questions: Question[] = [
  {
    ask: { en: 'How does that song go?', fr: 'Elle se joue comment, cette chanson ?' },
    found: { en: 'Guitar since 2021, and piano too. The Moonlight Sonata is still winning.', fr: 'La guitare depuis 2021, et le piano aussi. Pour l’instant, la Sonate au clair de lune gagne.' },
  },
  {
    ask: { en: 'Why do things fall?', fr: 'Pourquoi les choses tombent ?' },
    found: { en: 'A baccalaureate in physical sciences. Short answer: gravity.', fr: 'Un bac en sciences physiques. Réponse courte : la gravité.' },
  },
  {
    ask: { en: 'How does a website work?', fr: 'Comment marche un site web ?' },
    found: { en: 'So I learned to build one. Then the server behind it, then the database behind that.', fr: 'Alors j’ai appris à en faire un. Puis le serveur derrière, puis la base de données derrière le serveur.' },
  },
  {
    ask: { en: 'Can a computer learn?', fr: 'Un ordinateur peut-il apprendre ?' },
    found: { en: 'Python, machine learning, and a small assistant that runs on my own computer.', fr: 'Python, le machine learning, et un petit assistant qui tourne sur mon propre ordinateur.' },
  },
  {
    ask: { en: 'And who could break in?', fr: 'Et qui pourrait entrer par effraction ?' },
    found: { en: 'Ethical hacking. You build better locks once you know how they open.', fr: 'Le hacking éthique. On fait de meilleures serrures quand on sait comment elles s’ouvrent.' },
  },
  {
    ask: { en: 'What’s the point of it all?', fr: 'Et le sens de tout ça ?' },
    found: { en: 'Camus, Nietzsche, Marcus Aurelius. Three answers, and they don’t agree.', fr: 'Camus, Nietzsche, Marc Aurèle. Trois réponses, et ils ne sont pas d’accord.' },
  },
  {
    ask: { en: 'What don’t I know yet?', fr: 'Qu’est-ce que je ne sais pas encore ?' },
    found: { en: 'Almost everything. That’s the part I like.', fr: 'Presque tout. C’est ce qui me plaît.' },
  },
];
