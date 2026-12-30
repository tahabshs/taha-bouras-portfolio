import type { Text } from '../lib/i18n';

export interface Project {
  /** Used in the address (#projects/mirava) and in the names of its pictures. */
  slug: string;
  title: string;
  /** One line on the sign beside the door. */
  line: Text;
  kind: Text;
  year: string;
  /** Said out loud when it is not a finished, public product. */
  status?: Text;
  about: Text;
  did: Record<'en' | 'fr', string[]>;
  tools: string[];
  /** Public address, or '' when it is not online. */
  link: string;
  /** Public source code, or ''. */
  code: string;
  /** Files in /src/assets/images/projects. `door` hangs behind the door; without it the door stays ajar. */
  pictures: { door?: string; wide?: string; more?: string; phone?: string };
}

const pictures = (slug: string, more = false) => ({
  door: `${slug}-door.webp`,
  wide: `${slug}-wide.webp`,
  phone: `${slug}-phone.webp`,
  ...(more && { more: `${slug}-more.webp` }),
});

export const projects: Project[] = [
  {
    slug: 'mirava',
    title: 'Mirava Surfhouse',
    line: {
      en: 'A surf house near Agadir. Guests see waves, the team sees who arrives on Tuesday.',
      fr: 'Une surf house près d’Agadir. Les clients voient des vagues, l’équipe voit qui arrive mardi.',
    },
    kind: { en: 'Client project: website, booking and back office', fr: 'Projet client : site, réservation et back-office' },
    year: '2026',
    status: { en: 'Built and tested, not open to guests yet', fr: 'Construit et testé, pas encore ouvert aux clients' },
    about: {
      en: 'My biggest project so far, for a real client. Behind the ocean video there is a complete booking system: rooms, prices, payments, arrivals, housekeeping and a team with different access rights. In English, French and Arabic.',
      fr: 'Mon plus gros projet à ce jour, pour un vrai client. Derrière la vidéo de l’océan, il y a un vrai système de réservation : chambres, prix, paiements, arrivées, ménage et une équipe avec des droits différents. En français, en anglais et en arabe.',
    },
    did: {
      en: ['A 3D scene of a surfboard that follows the scroll', 'Online booking with a calendar and live prices', 'A back office for the team, with roles and activity history', '111 server tests and 31 browser tests, so I can sleep'],
      fr: ['Une planche de surf en 3D qui suit le défilement', 'La réservation en ligne, avec calendrier et prix en direct', 'Un back-office pour l’équipe, avec rôles et historique', '111 tests serveur et 31 tests navigateur, pour dormir tranquille'],
    },
    tools: ['React', 'Three.js', 'Tailwind', 'Node.js', 'Express', 'SQLite'],
    link: '',
    code: 'https://github.com/tahabshs/mirava-surf-house',
    pictures: pictures('mirava', true),
  },
  {
    slug: 'cleanmedi',
    title: 'CleanMedi Services',
    line: {
      en: 'A cleaning company in the south of France. My first client abroad.',
      fr: 'Une entreprise de nettoyage du sud de la France. Mon premier client à l’étranger.',
    },
    kind: { en: 'Freelance, client in France', fr: 'Freelance, client en France' },
    year: '2026',
    about: {
      en: 'CleanMedi cleans building sites, offices, Airbnb flats and residences around Toulon and Marseille. The site says what they do and gets you to a free quote before you lose interest.',
      fr: 'CleanMedi nettoie chantiers, bureaux, logements Airbnb et copropriétés autour de Toulon et de Marseille. Le site dit ce qu’ils font et vous mène au devis gratuit avant que vous ne changiez d’avis.',
    },
    did: {
      en: ['Everything: structure, design and code', 'Layouts made for phones first', 'Phone, e-mail and quote always one tap away'],
      fr: ['Tout : la structure, le design et le code', 'Des mises en page pensées d’abord pour mobile', 'Téléphone, e-mail et devis toujours à portée de pouce'],
    },
    tools: ['HTML', 'CSS', 'JavaScript'],
    link: 'https://cleanmediservices.netlify.app/',
    code: '',
    pictures: pictures('cleanmedi'),
  },
  {
    slug: 'trefellas',
    title: 'Trefellas',
    line: {
      en: 'The website of our own studio. The hardest clients were us.',
      fr: 'Le site de notre propre studio. Les clients les plus difficiles, c’était nous.',
    },
    kind: { en: 'Studio website, co-founder', fr: 'Site du studio, cofondateur' },
    year: '2026',
    about: {
      en: 'Trefellas is three developers in Meknes. Our logo has four pieces: three are us, the blue one is the client. The site lets you play with all of them, in English and French.',
      fr: 'Trefellas, ce sont trois développeurs à Meknès. Notre logo a quatre pièces : trois pour nous, et la bleue pour le client. Le site vous laisse jouer avec toutes, en français et en anglais.',
    },
    did: {
      en: ['An opening scene built from the pieces of the logo', 'Case studies for our client work', 'Small live demos of what we sell', 'A contact form that works by keyboard too'],
      fr: ['Une scène d’ouverture construite avec les pièces du logo', 'Des études de cas de nos projets clients', 'De petites démos en direct de ce que nous proposons', 'Un formulaire de contact utilisable au clavier'],
    },
    tools: ['Next.js', 'React', 'TypeScript', 'Tailwind', 'Framer Motion'],
    link: 'https://trefellas.vercel.app/',
    code: '',
    pictures: pictures('trefellas'),
  },
  {
    slug: 'collabify',
    title: 'Collabify',
    line: {
      en: 'A place for brands and creators to find each other. For now, a very clickable idea.',
      fr: 'Un endroit où marques et créateurs se trouvent. Pour l’instant, une idée très cliquable.',
    },
    kind: { en: 'Product prototype, team of three', fr: 'Prototype de produit, équipe de trois' },
    year: '2026',
    status: { en: 'Prototype: the screens are real, the numbers are not', fr: 'Prototype : les écrans sont vrais, les chiffres non' },
    about: {
      en: 'We wanted to show the idea before building the machine. So this is the whole journey on screen: sign up, pick a side, find a match, follow a campaign.',
      fr: 'Nous voulions montrer l’idée avant de construire la machine. Voici donc tout le parcours à l’écran : s’inscrire, choisir son camp, trouver un partenaire, suivre une campagne.',
    },
    did: {
      en: ['Twelve linked pages, from landing page to analytics', 'Separate dashboards for brands and for creators', 'Charts, filters and pricing you can actually click'],
      fr: ['Douze pages reliées, de l’accueil aux statistiques', 'Un tableau de bord pour les marques, un autre pour les créateurs', 'Des graphiques, des filtres et des tarifs vraiment cliquables'],
    },
    tools: ['HTML', 'CSS', 'JavaScript', 'Chart.js'],
    link: 'https://coollabifyy.netlify.app/',
    code: '',
    pictures: pictures('collabify', true),
  },
  {
    slug: 'devtalk',
    title: 'DevTalk',
    line: {
      en: 'A social network for developers. Yes, someone always asks about centring a div.',
      fr: 'Un réseau social pour développeurs. Oui, quelqu’un demande toujours comment centrer une div.',
    },
    kind: { en: 'School project, full stack', fr: 'Projet d’école, full stack' },
    year: '2026',
    about: {
      en: 'Accounts, a feed, posts, likes, comments and profiles, written in plain PHP without a framework. The best way to understand what frameworks do for you.',
      fr: 'Des comptes, un fil, des publications, des likes, des commentaires et des profils, en PHP pur, sans framework. La meilleure façon de comprendre à quoi ils servent.',
    },
    did: {
      en: ['The database and every page on top of it', 'Prepared statements against SQL injection', 'Hashed passwords and protection against XSS'],
      fr: ['La base de données et toutes les pages au-dessus', 'Des requêtes préparées contre les injections SQL', 'Des mots de passe hachés et une protection contre les failles XSS'],
    },
    tools: ['PHP', 'MySQL', 'JavaScript', 'HTML', 'CSS'],
    link: '',
    code: '',
    pictures: pictures('devtalk'),
  },
  {
    slug: 'taha-ai',
    title: 'Taha AI',
    line: {
      en: 'A coding assistant that lives on my own computer. No cloud, no subscription.',
      fr: 'Un assistant de code qui vit sur mon ordinateur. Pas de cloud, pas d’abonnement.',
    },
    kind: { en: 'Personal experiment', fr: 'Expérience personnelle' },
    year: '2026',
    status: { en: 'Prototype: it works in a terminal, the interface comes next', fr: 'Prototype : il marche dans un terminal, l’interface viendra après' },
    about: {
      en: 'Two small language models share the work. One understands what I want and picks the tools, the other writes the code. Everything runs locally with Ollama.',
      fr: 'Deux petits modèles de langage se partagent le travail. L’un comprend ce que je veux et choisit les outils, l’autre écrit le code. Tout tourne en local avec Ollama.',
    },
    did: {
      en: ['An agent that can read, create and edit files', 'A second model used only for code', 'All of it in Python, step by step'],
      fr: ['Un agent qui lit, crée et modifie des fichiers', 'Un deuxième modèle réservé au code', 'Le tout en Python, étape par étape'],
    },
    tools: ['Python', 'Ollama', 'Qwen 2.5'],
    link: '',
    code: '',
    pictures: { door: 'taha-ai-door.webp', wide: 'taha-ai-wide.webp' },
  },
  {
    slug: 'kri-liya',
    title: 'Kri Liya',
    line: {
      en: 'Borrow a drill from a neighbour instead of buying one for a single hole.',
      fr: 'Louer la perceuse d’un voisin au lieu d’en acheter une pour un seul trou.',
    },
    kind: { en: 'Team project, six students', fr: 'Projet d’équipe, six étudiants' },
    year: '2026',
    status: { en: 'In progress, please do not feed the cat', fr: 'En cours, merci de ne pas nourrir le chat' },
    about: {
      en: 'A platform for renting and lending everyday objects between people. We are building it as a team, with Scrum, four one-week sprints and a Jira board.',
      fr: 'Une plateforme pour louer et prêter des objets du quotidien entre particuliers. Nous la construisons en équipe, avec Scrum, quatre sprints d’une semaine et un tableau Jira.',
    },
    did: {
      en: ['Planned: listings, search and filters', 'Planned: rental requests that never overlap', 'Planned: a dashboard for owners and renters'],
      fr: ['Prévu : annonces, recherche et filtres', 'Prévu : des demandes de location qui ne se chevauchent jamais', 'Prévu : un tableau de bord pour propriétaires et locataires'],
    },
    tools: ['React', 'Laravel', 'MongoDB', 'Jira'],
    link: '',
    code: 'https://github.com/tahabshs/kri-liya',
    pictures: {},
  },
];

export const projectBySlug = (slug: string) => projects.find((project) => project.slug === slug);
/** The part of a title that fits in a sentence: "Mirava", not "Mirava Surfhouse". */
export const shortTitle = ({ title }: Project) => title.replace(/ (Surfhouse|Services)$/, '');

export interface StudioSite {
  name: string;
  line: Text;
  link: string;
  picture: string;
  /** Width and height of the picture, so the page keeps its place free while it loads. */
  size: [number, number];
}

/** Client sites I worked on with Trefellas. All of them are online. */
export const studioSites: StudioSite[] = [
  { name: 'Assia Dahmouni', line: { en: 'a journalist', fr: 'une journaliste' }, link: 'https://assia-dahmouni.vercel.app/', picture: 'assia.webp', size: [1000, 556] },
  { name: 'Phare Pro Max', line: { en: 'headlight repairs at your door', fr: 'la rénovation de phares à domicile' }, link: 'https://phare-pro-max.vercel.app/', picture: 'phare.webp', size: [1000, 556] },
  { name: 'PIE Market', line: { en: 'a student fair', fr: 'une foire étudiante' }, link: 'https://pie-market.netlify.app/', picture: 'pie-market.webp', size: [1000, 556] },
  { name: 'Khadija Sbaa', line: { en: 'a creative portfolio', fr: 'un portfolio créatif' }, link: 'https://khadija-sbaa.vercel.app/', picture: 'khadija.webp', size: [1000, 561] },
  { name: 'Aman Al Khayriya', line: { en: 'a charity, in Arabic', fr: 'une association, en arabe' }, link: 'https://aman-charity-seven.vercel.app/', picture: 'aman.webp', size: [640, 706] },
  { name: 'Habib Auto Parts', line: { en: 'a car parts shop', fr: 'un magasin de pièces auto' }, link: 'https://habib-tan.vercel.app/', picture: 'habib.webp', size: [1000, 289] },
];
