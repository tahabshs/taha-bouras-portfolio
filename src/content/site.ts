/**
 * Everything personal lives here. Change a value, run `npm run build`, done.
 * Leave a string empty ('') and the site simply hides that item.
 */
export const site = {
  name: 'Taha Bouras',
  firstName: 'Taha',
  role: { en: 'Full-stack developer', fr: 'Développeur full-stack' },
  city: { en: 'Meknes', fr: 'Meknès' },
  country: { en: 'Morocco', fr: 'Maroc' },
  timeZone: 'Africa/Casablanca',
  birthDate: '2006-07-25',
  school: 'OFPPT ISTAG Bab Tizimi',

  email: 'tahabouras78@gmail.com',
  phone: '+212 696 143 138',

  /** A file in /public. */
  cv: 'Taha-Bouras-CV.pdf',

  internship: {
    /** Set to false once you have found one, and every mention disappears. */
    open: true,
    /** How long, from when, and where. */
    dates: {
      en: 'We can work out the length and the dates together. Remote is ideal, the cat already has a desk.',
      fr: 'La durée et les dates, on en parle ensemble. À distance, c’est l’idéal : le chat a déjà son bureau.',
    },
  },

  links: [
    { label: 'GitHub', href: 'https://github.com/tahabshs' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/taha-bouras-a293933a5' },
    { label: 'Instagram', href: 'https://www.instagram.com/taha.otaku3/' },
  ],

  /** The contact form is sent through EmailJS. */
  emailjs: {
    publicKey: 'DHdJgNQmG0UXyOj9t',
    serviceId: 'service_ygclygf',
    templateId: 'template_jeqylq8',
  },
} as const;

export function ageOn(date: Date, birthDate: string = site.birthDate): number {
  const [year, month, day] = birthDate.split('-').map(Number);
  const hadBirthday =
    date.getMonth() + 1 > month || (date.getMonth() + 1 === month && date.getDate() >= day);
  return date.getFullYear() - year - (hadBirthday ? 0 : 1);
}
