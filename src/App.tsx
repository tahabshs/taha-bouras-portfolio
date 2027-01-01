import { useEffect } from 'react';
import { Header } from './components/Header';
import { Intro } from './components/Intro';
import { WorldProvider } from './components/WorldProvider';
import { startMagnets, startReveals } from './lib/effects';
import { t } from './lib/i18n';
import { handleAnchorClicks, ScrollTrigger, startSmoothScroll } from './lib/scroll';
import { About } from './sections/About';
import { Certificates } from './sections/Certificates';
import { Contact } from './sections/Contact';
import { Evening } from './sections/Evening';
import { Guitar } from './sections/Guitar';
import { Hallway } from './sections/Hallway';
import { Hero } from './sections/Hero';
import { Internship } from './sections/Internship';
import { Library } from './sections/Library';
import { Projects } from './sections/Projects';
import { Skills } from './sections/Skills';

export function App() {
  useEffect(() => {
    const stops = [startSmoothScroll(), handleAnchorClicks(), startReveals(), startMagnets()];
    void document.fonts.ready.then(() => ScrollTrigger.refresh());
    return () => stops.forEach((stop) => stop());
  }, []);

  return (
    <WorldProvider>
      <a className="button skip" href="#about">{t({ en: 'Skip to the content', fr: 'Aller au contenu' })}</a>
      <Header />
      <main>
        <Hero />
        <About />
        <Projects />
        <Certificates />
        <Skills />
        <Hallway />
        <Guitar />
        <Evening />
        <Library />
        <Internship />
        <Contact />
      </main>
      <Intro />
    </WorldProvider>
  );
}
