import { useEffect } from 'react';
import { About } from './components/About';
import { Contact } from './components/Contact';
import { Footer } from './components/Footer';
import { Hero } from './components/Hero';
import { Logbook } from './components/Logbook';
import { Nav } from './components/Nav';
import { Sky } from './components/Sky';
import { Work } from './components/Work';
import { launchMeteors } from './lib/meteors';

const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];

declare global {
  interface Window {
    wish?: () => string;
  }
}

/** Old hash routes from the v1 desktop, mapped to sections of this page. */
const LEGACY_HASHES: Record<string, string> = {
  projects: 'work',
  achievements: 'logbook',
  certificate: 'logbook',
  notepad: 'about',
};

export default function App() {
  useEffect(() => {
    const raw = window.location.hash.slice(1).split('/')[0];
    const target = LEGACY_HASHES[raw];
    if (target) {
      history.replaceState(null, '', `#${target}`);
      document.getElementById(target)?.scrollIntoView();
    }
  }, []);

  useEffect(() => {
    let step = 0;
    const onKey = (e: KeyboardEvent) => {
      step = e.key === KONAMI[step] || e.key.toLowerCase() === KONAMI[step] ? step + 1 : e.key === KONAMI[0] ? 1 : 0;
      if (step === KONAMI.length) {
        step = 0;
        launchMeteors(30);
      }
    };
    window.addEventListener('keydown', onKey);

    window.wish = () => {
      launchMeteors(8);
      return 'Wish granted (probably). Now go read the source: https://github.com/xArE0/Portfolio';
    };
    console.log(
      '%c✦ hello, night owl.%c\nType wish() for a shooting star.',
      'font: italic 20px Georgia, serif; color: #f6c97a',
      'color: #9a99a3',
    );
    return () => {
      window.removeEventListener('keydown', onKey);
      delete window.wish;
    };
  }, []);

  return (
    <>
      <a href="#work" className="sr-only z-50 rounded bg-paper px-3 py-2 text-ink focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        Skip to work
      </a>
      <Sky />
      <div className="pointer-events-none fixed inset-0 -z-20 bg-[radial-gradient(120%_80%_at_80%_-10%,#1a1f3a_0%,#0b0d16_45%,#07080c_100%)]" />
      <Nav />
      <main>
        <Hero />
        <Work />
        <Logbook />
        <About />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
