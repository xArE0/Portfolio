import type { RefObject } from 'react';
import { STOPS, yearsAt } from '../story';

const MARKS = STOPS.map(s => ({ ...s, years: yearsAt(s.id) }));

/** Where you are on the climb. A rail on wide screens, a strip along the bottom on phones. */
export function Timeline({ stop, bar }: { stop: number; bar: RefObject<HTMLElement | null> }) {
  return (
    <nav ref={bar} aria-label="The climb" className="timeline">
      <span className="timeline-line" aria-hidden="true" />
      <span className="timeline-walker" aria-hidden="true">@</span>
      <ol>
        {MARKS.map((s, i) => (
          <li key={s.id}>
            <a href={`#${s.id}`} aria-current={i === stop ? 'step' : undefined} data-passed={i <= stop || undefined}>
              <span className="timeline-dot" aria-hidden="true" />
              <span className="timeline-name">{s.name}</span>
              {s.years && <span className="timeline-year">{s.years}</span>}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
