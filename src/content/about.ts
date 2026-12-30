import type { Text } from '../lib/i18n';

export interface Step {
  /** Set very large inside the arch, so keep it short. */
  when: Text;
  title: Text;
  note: Text;
}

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
    title: { en: 'Trefellas', fr: 'Trefellas' },
    note: { en: 'The web studio I started with two friends', fr: 'Le studio web lancé avec deux amis' },
  },
];

export const languages: Array<{ name: Text; level: Text }> = [
  { name: { en: 'Arabic', fr: 'arabe' }, level: { en: 'native', fr: 'langue maternelle' } },
  { name: { en: 'English', fr: 'anglais' }, level: { en: 'B2', fr: 'B2' } },
  { name: { en: 'French', fr: 'français' }, level: { en: 'B1', fr: 'B1' } },
  { name: { en: 'Cat', fr: 'chat' }, level: { en: 'still learning', fr: 'en cours d’apprentissage' } },
];

export const clubs: Array<{ name: string; note: Text }> = [
  { name: 'Enactus', note: { en: 'student projects with a social purpose', fr: 'des projets étudiants à but social' } },
  { name: 'PIE', note: { en: 'the entrepreneurial innovation programme', fr: 'le Programme d’Innovation Entrepreneuriale' } },
];
