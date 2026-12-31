# Taha Bouras, portfolio

![Four Moroccan gates that spell TAHA under a full moon, with a black cat on the third one](public/og.jpg)

A walk from midnight to sunrise through a small Moroccan city. The skills are a piano you can play, the projects are seven doors you can walk through, the hobbies are six guitar strings, and the books stand on a shelf you can take them from. In English and French.

Built with React, TypeScript, Three.js, GSAP and Lenis. Every 3D model, texture and sound is made in code.

## Run it

You need [Node.js](https://nodejs.org) 22.12 or newer.

```
npm install      once
npm run dev      live preview while you edit
npm run build    writes the finished site to dist/
```

`dist` is not in this repository. A host such as Netlify or Vercel makes it for you: the build command is `npm run build` and the folder to publish is `dist`.

In VS Code, Live Server opens `dist`, so run `npm run build` first to see your changes there. Use the address `localhost`, not `127.0.0.1`: YouTube only plays the song on a named address.

## Change the content

All the words are in `src/content`. Most texts come in pairs, `en` and `fr`: change both.

| File | What it holds |
| --- | --- |
| `site.ts` | name, email, phone, links, CV, internship, EmailJS keys |
| `about.ts` | the paragraph about me and the path so far |
| `curious.ts` | the questions the ball of yarn visits |
| `skills.ts` | 15 white keys (skills) and 10 black keys (tools), and where each one was used |
| `projects.ts` | one entry per door |
| `certificates.ts` | the certificates and their PDFs |
| `strings.ts` | the six guitar strings and the chords |
| `evening.ts` | chess, the song on the record, anime and games |
| `books.ts` | the library: every book, its cover and what is said about it |

- **Internship:** the sentence about the length and the dates is `internship.dates` in `site.ts`. When you have found one, set `open: false` and every mention disappears.
- **New project:** add an entry to `projects.ts` and its pictures to `src/assets/images/projects`. Without a `door` picture the door stays ajar.
- **New certificate:** put the PDF in `public/certificates`, a picture of it in `src/assets/images/certificates`, and add an entry to `certificates.ts`. An entry without a `date` shows a sealed envelope: earned, but the paper has not arrived. When it does, add the files and the `date`.
- **Another song:** in `evening.ts`, change `song.title` and `song.video`, the part after `v=` in a YouTube address. Only use official uploads that may be played on other sites.
- **Finished a book:** in `books.ts`, change its `shelf` from `next` to `read`.
- **New CV:** replace `public/Taha-Bouras-CV.pdf`.
- **Once the site is online:** in `index.html` and `fr/index.html`, change `og:image` to the full address of `og.jpg`, so shared links show the picture.

## How it is organised

| Folder | |
| --- | --- |
| `src/sections` | the page, top to bottom |
| `src/components` | header, opening, gates, project pages, contact form, cats |
| `src/world` | the 3D scenes (no React in here) |
| `src/lib` | scroll, sound, languages, shared helpers |
| `src/styles` | colours in `tokens.css`, one file per section |

Visitors who prefer reduced motion, or whose device has no WebGL 2, get a simple version with the same content.
