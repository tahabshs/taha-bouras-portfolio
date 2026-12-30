import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/** The English and the French page share most of their <head>. It lives in src/head.html. */
const sharedHead: Plugin = {
  name: 'shared-head',
  transformIndexHtml: {
    order: 'pre',
    handler: (html) => html.replace(/^ *<!--shared-head-->\r?\n/m, () => readFileSync(new URL('./src/head.html', import.meta.url), 'utf8')),
  },
};

export default defineConfig({
  // Relative URLs, so the built site works on any host and in any sub-folder
  // (GitHub Pages, Netlify, Vercel, or Live Server pointed at /dist).
  base: './',
  plugins: [sharedHead, react()],
  define: { __BUILD_DATE__: JSON.stringify(new Date().toISOString().slice(0, 10)) },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 900,
    rolldownOptions: { input: ['index.html', 'fr/index.html'] },
  },
});
