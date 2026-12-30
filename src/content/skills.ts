import { getLocale, type Text } from '../lib/i18n';

export interface Skill {
  name: string;
  /** Only when the French name is different. */
  nameFr?: string;
  /** Slugs from projects.ts. */
  projects: string[];
  /** Ids from certificates.ts. */
  certificates: string[];
  /** Said instead of, or after, the list of projects. */
  note?: Text;
}

const HERE: Text = { en: 'Also: the page you are on.', fr: 'Et aussi : la page que vous regardez.' };

/** Fifteen white keys, C to C: what I write code with. */
export const code: Skill[] = [
  { name: 'HTML', projects: ['mirava', 'cleanmedi', 'trefellas', 'collabify', 'devtalk'], certificates: [], note: HERE },
  { name: 'CSS', projects: ['mirava', 'cleanmedi', 'trefellas', 'collabify', 'devtalk'], certificates: [], note: HERE },
  { name: 'JavaScript', projects: ['mirava', 'cleanmedi', 'collabify'], certificates: ['javascript-introduction', 'javascript-getting-started'] },
  { name: 'React', projects: ['mirava', 'trefellas', 'kri-liya'], certificates: [], note: HERE },
  { name: 'Tailwind', projects: ['mirava', 'trefellas'], certificates: [] },
  { name: 'Bootstrap', projects: [], certificates: [], note: { en: 'Used in Meet2Learn, a study-group site from 2025.', fr: 'Utilisé dans Meet2Learn, un site de groupes d’étude de 2025.' } },
  { name: 'PHP', projects: ['devtalk', 'kri-liya'], certificates: [] },
  { name: 'Laravel', projects: ['kri-liya'], certificates: [] },
  { name: 'Node.js', projects: ['mirava'], certificates: ['nodejs-language-fundamentals'] },
  { name: 'Python', projects: ['taha-ai'], certificates: ['intro-to-python', 'customer-analytics-in-python', 'data-cleaning-with-pandas', 'data-ingestion-with-pandas'] },
  { name: 'MySQL', projects: ['devtalk'], certificates: ['sql'] },
  { name: 'PostgreSQL', projects: [], certificates: ['sql'] },
  { name: 'MongoDB', projects: ['kri-liya'], certificates: [] },
  { name: 'AI', nameFr: 'IA', projects: ['taha-ai'], certificates: ['intro-to-ai', 'intro-to-nlp-for-ai', 'machine-learning-process', 'ai-at-work'] },
  { name: 'Security', nameFr: 'Sécurité', projects: ['devtalk', 'mirava'], certificates: ['introduction-to-ethical-hacking'] },
];

/** The first six are the part of a website you see. The rest is the part you do not. */
export const FRONT = 6;

/** Ten black keys, C sharp upwards: the tools around the code. */
export const tools: Skill[] = [
  { name: 'Git', projects: ['mirava', 'trefellas', 'kri-liya'], certificates: ['git-and-github'] },
  { name: 'GitHub', projects: ['mirava', 'trefellas', 'kri-liya'], certificates: ['git-and-github'] },
  { name: 'Linux', projects: ['mirava'], certificates: [] },
  { name: 'Postman', projects: [], certificates: [], note: { en: 'Self-taught. I ask the server questions, it answers in numbers.', fr: 'Appris seul. Je pose des questions au serveur, il répond en chiffres.' } },
  { name: 'VS Code', projects: [], certificates: [], note: { en: 'Where all of this gets typed.', fr: 'C’est là que tout ça s’écrit.' } },
  { name: 'Figma', projects: [], certificates: [], note: { en: 'Self-taught. Moving a box here is cheaper than moving it in CSS.', fr: 'Appris seul. Déplacer une boîte ici coûte moins cher qu’en CSS.' } },
  { name: 'Supabase', projects: [], certificates: [], note: { en: 'Self-taught. A database before the coffee gets cold.', fr: 'Appris seul. Une base de données avant que le café refroidisse.' } },
  { name: 'REST APIs', projects: ['mirava', 'taha-ai'], certificates: [] },
  { name: 'UML', projects: [], certificates: [], note: { en: 'Boxes and arrows, before any code.', fr: 'Des boîtes et des flèches, avant le code.' } },
  { name: 'Jira', projects: ['kri-liya'], certificates: [] },
];

/** White keys first, then black. The piano and the page both use this order. */
export const skills: Skill[] = [...code, ...tools];

export const skillName = ({ name, nameFr }: Skill): string => (getLocale() === 'fr' && nameFr) || name;

/** How often a skill turns up in the work on this page, from 0 to 1. Sets the height of its light. */
const uses = ({ projects, certificates, note }: Skill) => projects.length + certificates.length + (note ? 1 : 0);
const most = Math.max(...skills.map(uses));
export const proof = (skill: Skill): number => uses(skill) / most;
