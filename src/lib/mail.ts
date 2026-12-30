import { site } from '../content/site';
import { t } from './i18n';

export interface Letter {
  name: string;
  email: string;
  message: string;
}

export type LetterErrors = Partial<Record<keyof Letter, string>>;

export function checkLetter({ name, email, message }: Letter): LetterErrors {
  const errors: LetterErrors = {};
  if (!name.trim()) errors.name = t({ en: 'Please tell me your name.', fr: 'Il me faut votre nom.' });
  if (!email.trim()) errors.email = t({ en: 'I need an address to reply to.', fr: 'Il me faut une adresse pour répondre.' });
  else if (!/^\S+@\S+\.\S{2,}$/.test(email.trim())) errors.email = t({ en: 'That address does not look complete.', fr: 'Cette adresse a l’air incomplète.' });
  if (!message.trim()) errors.message = t({ en: 'The letter is still empty.', fr: 'La lettre est encore vide.' });
  return errors;
}

/** Sends the letter through EmailJS. The library only loads when it is needed. */
export async function sendLetter({ name, email, message }: Letter): Promise<void> {
  const { send } = await import('@emailjs/browser');
  const { serviceId, templateId, publicKey } = site.emailjs;
  await send(serviceId, templateId, { from_name: name.trim(), from_email: email.trim(), message: message.trim() }, { publicKey });
}

/** Opens the visitor's own mail app with the same text, in case sending fails. */
export function mailtoLink({ name, message }: Letter): string {
  const subject = encodeURIComponent(t({ en: `Hello from ${name.trim() || 'your website'}`, fr: `Bonjour de ${name.trim() || 'votre site'}` }));
  return `mailto:${site.email}?subject=${subject}&body=${encodeURIComponent(message.trim())}`;
}
