import type { ReactNode } from 'react';
import type { StopId } from '../story';

interface StopProps {
  id: StopId;
  kicker: string;
  title: string;
  children: ReactNode;
}

export function Stop({ id, kicker, title, children }: StopProps) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="stop">
      <div className="stop-column">
        <div className="panel">
          <p className="panel-bar" aria-hidden="true"><span>{kicker}</span> {title}</p>
          <p className="kicker">{kicker}</p>
          <h2 id={`${id}-title`} className="title">{title}</h2>
          {children}
        </div>
      </div>
    </section>
  );
}
