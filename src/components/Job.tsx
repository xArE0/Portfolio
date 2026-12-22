import type { JobItem } from '../contentLoader';

export function Job({ item }: { item: JobItem }) {
  const { title, company, start, end } = item.meta;
  const from = start?.slice(0, 4);
  const to = end?.slice(0, 4) ?? 'now';

  return (
    <article className="milestone">
      <p className="milestone-meta">
        <span className="milestone-when">{from && from !== to ? `${from}–${to}` : to}</span>
        <span>@ work</span>
      </p>
      <h3>{title}</h3>
      <p>{company}</p>
    </article>
  );
}
