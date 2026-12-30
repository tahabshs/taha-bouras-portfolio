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
    /** When and where. For example { en: 'From March 2027.', fr: 'À partir de mars 2027.' }. */
    dates: { en: 'Remote suits me best, and the dates are open.', fr: 'À distance, c’est l’idéal, et les dates sont libres.' },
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
