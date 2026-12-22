import type { JobItem } from '../contentLoader';

/** "2026-07" reads as "Jul 2026"; a bare year stays a year. */
function when(date: string) {
  if (date.length < 7) return date;
  return new Intl.DateTimeFormat('en', { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${date.slice(0, 7)}-01`));
}

export function Job({ item }: { item: JobItem }) {
  const { title, company, type, start, end } = item.meta;
  const from = start && when(start);
  const to = end ? when(end) : start && 'now';

  return (
    <article className="milestone">
      <p className="milestone-meta">
        {to && <span className="milestone-when">{from && from !== to ? `${from}–${to}` : to}</span>}
        <span>@ {type ? type.toLowerCase() : 'work'}</span>
      </p>
      <h3>{title}</h3>
      <p>{company}</p>
    </article>
  );
}
