import { renderToString } from 'react-dom/server';
import { App } from './App';
import { setLocale, type Locale } from './lib/i18n';

export function render(locale: Locale): string {
  setLocale(locale);
  return renderToString(<App />);
}
