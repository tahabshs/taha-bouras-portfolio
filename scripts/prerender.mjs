// Renders the React page to plain HTML after `vite build`, once in English and once in French,
// so the content is visible before JavaScript loads (faster first paint, better for search engines).
import { readFile, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';

const tempDir = resolve('.prerender');
const pages = [
  { locale: 'en', file: 'dist/index.html', root: './' },
  { locale: 'fr', file: 'dist/fr/index.html', root: '../' },
];

await build({
  logLevel: 'warn',
  build: { ssr: 'src/entry-server.tsx', outDir: tempDir, emptyOutDir: true, copyPublicDir: false, rolldownOptions: { input: 'src/entry-server.tsx' } },
});
const { render } = await import(pathToFileURL(resolve(tempDir, 'entry-server.js')).href);

for (const { locale, file, root } of pages) {
  const page = await readFile(resolve(file), 'utf8');
  if (!page.includes('<!--app-html-->')) throw new Error(`Prerender marker missing from ${file}`);
  // Pictures must also be found when the site lives in a sub-folder.
  const html = render(locale).replace(/(["\s,])\/assets\//g, `$1${root}assets/`);
  await writeFile(resolve(file), page.replace('<!--app-html-->', () => html));
  console.log(`✓ prerendered ${file}`);
}
await rm(tempDir, { recursive: true, force: true });
