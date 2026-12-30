import type { Text } from '../lib/i18n';

export type CertificateGroup = 'data' | 'web' | 'security';

export interface Certificate {
  /** Name of the PDF in /public/certificates and of the picture in /src/assets/images/certificates. */
  id: string;
  title: string;
  group: CertificateGroup;
  issuer: string;
  /** ISO date. Without one, the certificate is earned but the PDF has not arrived yet. */
  date?: string;
}

export const groups: Record<CertificateGroup, Text> = {
  data: { en: 'Data and AI', fr: 'Data et IA' },
  web: { en: 'Web and code', fr: 'Web et code' },
  security: { en: 'Security', fr: 'Sécurité' },
};

const DATA_SCIENCE = '365 Data Science';
const SKILLSOFT = 'Skillsoft, OFPPT';
const NOVEMBER = '2025-11-20';

/**
 * Grouped, because the pile on the page follows this order.
 * When a missing PDF arrives: add the PDF, its picture and the date.
 */
export const certificates: Certificate[] = [
  { id: 'nodejs-language-fundamentals', title: 'Node.js: Language Fundamentals', group: 'web', issuer: SKILLSOFT, date: '2026-05-14' },
  { id: 'javascript-getting-started', title: 'Getting Started with JavaScript', group: 'web', issuer: SKILLSOFT, date: '2026-03-08' },
  { id: 'javascript-introduction', title: 'JavaScript: Introduction', group: 'web', issuer: SKILLSOFT, date: '2026-03-07' },
  { id: 'git-and-github', title: 'Git and GitHub', group: 'web', issuer: DATA_SCIENCE, date: NOVEMBER },
  { id: 'intro-to-python', title: 'Introduction to Python', group: 'web', issuer: DATA_SCIENCE, date: NOVEMBER },
  { id: 'structured-programming-in-python', title: 'Programmation structurée en Python', group: 'web', issuer: 'OFPPT' },
  { id: 'sql', title: 'SQL', group: 'data', issuer: DATA_SCIENCE, date: NOVEMBER },
  { id: 'ai-at-work', title: 'L’IA au travail', group: 'data', issuer: SKILLSOFT, date: '2026-02-26' },
  { id: 'intro-to-ai', title: 'Intro to AI', group: 'data', issuer: DATA_SCIENCE, date: NOVEMBER },
  { id: 'intro-to-nlp-for-ai', title: 'Intro to NLP for AI', group: 'data', issuer: DATA_SCIENCE, date: NOVEMBER },
  { id: 'machine-learning-process', title: 'The Machine Learning Process', group: 'data', issuer: DATA_SCIENCE, date: NOVEMBER },
  { id: 'intro-to-data-science', title: 'Data and Data Science', group: 'data', issuer: DATA_SCIENCE, date: NOVEMBER },
  { id: 'customer-analytics-in-python', title: 'Customer Analytics in Python', group: 'data', issuer: DATA_SCIENCE, date: NOVEMBER },
  { id: 'data-cleaning-with-pandas', title: 'Data Cleaning with pandas', group: 'data', issuer: DATA_SCIENCE, date: NOVEMBER },
  { id: 'data-ingestion-with-pandas', title: 'Data Ingestion with pandas', group: 'data', issuer: DATA_SCIENCE, date: NOVEMBER },
  { id: 'introduction-to-ethical-hacking', title: 'CEH v13: Ethical Hacking', group: 'security', issuer: SKILLSOFT, date: '2026-04-25' },
  { id: 'fundamental-cybersecurity-practitioner', title: 'Fundamental Cybersecurity Practitioner', group: 'security', issuer: 'OFPPT' },
];
