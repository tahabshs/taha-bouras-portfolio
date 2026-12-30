import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { site } from '../content/site';
import { t } from '../lib/i18n';
import { checkLetter, mailtoLink, sendLetter, type Letter, type LetterErrors } from '../lib/mail';
import { Seal } from './Seal';

const blank: Letter = { name: '', email: '', message: '' };

/** The contact form, written as a letter with gaps to fill in. */
export function ContactForm() {
  const form = useRef<HTMLFormElement>(null);
  const [letter, setLetter] = useState<Letter>(blank);
  const [errors, setErrors] = useState<LetterErrors>({});
  const [status, setStatus] = useState<'writing' | 'sending' | 'sent' | 'failed'>('writing');

  const write = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = event.target;
    setLetter((old) => ({ ...old, [name]: value }));
    setErrors((old) => ({ ...old, [name]: undefined }));
    if (status === 'failed') setStatus('writing');
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (status === 'sending') return;
    const found = checkLetter(letter);
    setErrors(found);
    const [first] = Object.keys(found);
    if (first) {
      form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    setStatus('sending');
    try {
      await sendLetter(letter);
      setStatus('sent');
    } catch {
      setStatus('failed');
    }
  };

  if (status === 'sent') {
    return (
      <div className="letter letter--sent" role="status">
        <Seal className="seal seal--stamped" />
        <p className="letter__thanks">{t({ en: 'Thank you', fr: 'Merci' })}, {letter.name.trim().split(' ')[0]}.</p>
        <p>{t({ en: `Your letter is on its way to ${site.city.en}.`, fr: `Votre lettre est en route pour ${site.city.fr}.` })}</p>
        <button
          type="button"
          className="link"
          onClick={() => {
            setLetter({ ...blank, name: letter.name, email: letter.email });
            setStatus('writing');
          }}
        >
          {t({ en: 'Write another one', fr: 'En écrire une autre' })}
        </button>
      </div>
    );
  }

  const field = (name: keyof Letter) => ({
    id: `letter-${name}`,
    name,
    value: letter[name],
    onChange: write,
    'aria-invalid': errors[name] ? true : undefined,
    'aria-describedby': errors[name] ? `letter-${name}-error` : undefined,
  });
  const error = (name: keyof Letter) =>
    errors[name] && (
      <span className="letter__error" id={`letter-${name}-error`} role="alert">
        {errors[name]}
      </span>
    );

  return (
    <form ref={form} className="letter" onSubmit={submit} noValidate>
      <Seal className="seal" />
      <p className="letter__dear">{t({ en: 'Dear', fr: 'Cher' })} {site.firstName},</p>
      <p className="letter__row">
        <label htmlFor="letter-name">{t({ en: 'my name is', fr: 'je m’appelle' })}</label>
        <input {...field('name')} type="text" autoComplete="name" placeholder={t({ en: 'your name', fr: 'votre nom' })} />
        {error('name')}
      </p>
      <p className="letter__row">
        <label htmlFor="letter-email">{t({ en: 'and you can reach me at', fr: 'et vous pouvez m’écrire à' })}</label>
        <input {...field('email')} type="email" autoComplete="email" inputMode="email" placeholder={t({ en: 'you@example.com', fr: 'vous@exemple.com' })} />
        {error('email')}
      </p>
      <p className="letter__row letter__row--message">
        <label htmlFor="letter-message">{t({ en: 'I would like to talk about', fr: 'j’aimerais vous parler de' })}</label>
        <textarea {...field('message')} rows={4} placeholder={t({ en: 'an internship, a website, a chess game…', fr: 'un stage, un site, une partie d’échecs…' })} />
        {error('message')}
      </p>
      <p className="letter__send">
        <button type="submit" className="button" disabled={status === 'sending'} data-magnetic>
          {status === 'sending' ? t({ en: 'Sending…', fr: 'Envoi…' }) : t({ en: 'Send the letter', fr: 'Envoyer la lettre' })}
        </button>
      </p>
      {status === 'failed' && (
        <p className="letter__failed" role="alert">
          {t({ en: 'The letter did not go through. Your text is safe:', fr: 'La lettre n’est pas partie. Votre texte est intact :' })}{' '}
          <a className="link" href={mailtoLink(letter)}>{t({ en: 'send it from your own mail app', fr: 'envoyez-la depuis votre messagerie' })}</a>.
        </p>
      )}
    </form>
  );
}
