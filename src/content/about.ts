import type { Text } from '../lib/i18n';

export interface Step {
  /** Set very large inside the arch, so keep it short. */
  when: Text;
  title: Text;
  note: Text;
}

/** Set very large, and read word by word while the page scrolls. */
export const statement: Text = {
  en: 'I’m curious about pretty much everything. A guitar chord, a chess opening, the way a server answers: I want to know how it works, then I want to try it myself. I’m ambitious too. Every project has to teach me something the last one didn’t.',
  fr: 'Je suis curieux d’à peu près tout. Un accord de guitare, une ouverture aux échecs, la façon dont un serveur répond : je veux comprendre comment ça marche, puis essayer moi-même. Et je suis ambitieux : chaque projet doit m’apprendre quelque chose que le précédent ne m’a pas appris.',
};

/** The road so far, oldest first. The last arch is still empty and belongs to the internship. */
export const path: Step[] = [
  {
    when: { en: '2024', fr: '2024' },
    title: { en: 'Baccalaureate', fr: 'Baccalauréat' },
    note: { en: 'Physical sciences', fr: 'Sciences physiques' },
  },
  {
    when: { en: '2025', fr: '2025' },
    title: { en: 'OFPPT ISTAG', fr: 'OFPPT ISTAG' },
    note: { en: 'Digital development, full-stack web, until 2027', fr: 'Développement digital, web full-stack, jusqu’en 2027' },
  },
  {
    when: { en: '2026', fr: '2026' },
    title: { en: 'First client abroad', fr: 'Premier client à l’étranger' },
    note: { en: 'A cleaning company in the south of France', fr: 'Une entreprise de nettoyage du sud de la France' },
  },
  {
    when: { en: '2026', fr: '2026' },
    title: { en: 'Mirava', fr: 'Mirava' },
    note: { en: 'My biggest project so far, for a surf house near Agadir', fr: 'Mon plus gros projet à ce jour, pour une surf house près d’Agadir' },
  },
];
