import { ArrowDown } from 'lucide-react';
import { CONTACT } from '../lib/contact';
import { moonPhase } from '../lib/moon';
import { kathmanduClock, useNow } from '../lib/time';
import { Moon } from './Moon';
import { launchMeteors } from '../lib/meteors';

export function Hero() {
  const now = useNow();
  const moon = moonPhase(now);
  const { time, status } = kathmanduClock(now);

  return (
    <section id="top" className="relative flex min-h-[100svh] flex-col justify-center px-5 pt-16 sm:px-8">
      <div className="mx-auto w-full max-w-6xl">
        <div className="absolute right-6 top-24 flex flex-col items-end gap-3 sm:right-12 sm:top-28 lg:right-[max(3rem,calc((100vw-72rem)/2))]">
          <div className="reveal" style={{ animationDelay: '900ms' }}>
            <Moon moon={moon} size={96} onClick={() => launchMeteors(5)} />
          </div>
          <p className="reveal max-w-[12rem] text-right font-mono text-[11px] leading-relaxed text-muted" style={{ animationDelay: '1100ms' }}>
            Tonight over Kathmandu:
            <br />
            <span className="text-paper/80">
              {moon.name.toLowerCase()}, {Math.round(moon.illumination * 100)}%
            </span>
          </p>
        </div>

        <p className="reveal mb-6 font-mono text-xs uppercase tracking-[0.25em] text-star" style={{ animationDelay: '100ms' }}>
          Full-stack developer · {CONTACT.location}
        </p>
        <h1 className="reveal font-display text-[clamp(3.4rem,11vw,9.5rem)] leading-[0.88] tracking-[-0.02em] text-paper" style={{ animationDelay: '250ms' }}>
          Avishek
          <br />
          <em className="text-paper/70">Shrestha</em>
        </h1>
        <p className="reveal mt-8 max-w-xl text-lg leading-relaxed text-paper/75 sm:text-xl" style={{ animationDelay: '450ms' }}>
          I build complete solutions — web apps, Android apps and the data behind them.
          Most of it, honestly, after dark.
        </p>

        <div className="reveal mt-10 flex flex-wrap items-center gap-x-8 gap-y-4" style={{ animationDelay: '650ms' }}>
          <a
            href="#work"
            className="group inline-flex items-center gap-2 rounded-full bg-paper px-5 py-2.5 text-sm font-medium text-ink transition-transform hover:-translate-y-0.5"
          >
            See the work
            <ArrowDown className="h-4 w-4 transition-transform group-hover:translate-y-0.5" />
          </a>
          <p className="flex items-center gap-2.5 font-mono text-xs text-muted" aria-live="off">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-star opacity-50 motion-reduce:hidden" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-star" />
            </span>
            {time} in Kathmandu — {status}
          </p>
        </div>
      </div>
    </section>
  );
}
