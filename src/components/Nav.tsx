import { useEffect, useState } from 'react';
import { kathmanduClock, useNow } from '../lib/time';

const LINKS = [
  { href: '#work', label: 'Work' },
  { href: '#logbook', label: 'Logbook' },
  { href: '#about', label: 'About' },
  { href: '#contact', label: 'Contact' },
];

export function Nav() {
  const now = useNow();
  const { time } = kathmanduClock(now);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-[background-color,border-color,backdrop-filter] duration-500 ${
        scrolled ? 'border-b border-white/[0.06] bg-ink/70 backdrop-blur-md' : 'border-b border-transparent'
      }`}
    >
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8" aria-label="Main">
        <a href="#top" className="font-display text-2xl italic tracking-tight text-paper" aria-label="Back to top">
          a<span className="text-star">.</span>s
        </a>
        <ul className="flex items-center gap-5 text-[13px] text-muted sm:gap-8">
          {LINKS.map(l => (
            <li key={l.href}>
              <a href={l.href} className="transition-colors hover:text-paper">
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <span className="hidden font-mono text-xs text-muted md:inline" title="Local time in Kathmandu">
          KTM <span className="text-paper">{time}</span>
        </span>
      </nav>
    </header>
  );
}
