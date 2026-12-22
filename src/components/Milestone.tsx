import { useState } from 'react';
import { createPortal } from 'react-dom';
import type { AchievementItem } from '../contentLoader';
import { yearOf } from '../story';
import { Lightbox } from './Lightbox';

const isThumb = (name: string) => /^thumb\./i.test(name);

export function Milestone({ item }: { item: AchievementItem }) {
  const [open, setOpen] = useState<number | null>(null);
  const images = item.mediaFiles.filter(m => m.type === 'image');
  const cover = images.find(m => isThumb(m.name)) ?? images[0];
  const rest = images.filter(m => !isThumb(m.name));
  const photos = rest.length ? rest : images;
  const award = item.meta.category === 'award';

  return (
    <article className="milestone">
      <p className="milestone-meta">
        {yearOf(item) && <time dateTime={yearOf(item)}>{yearOf(item)}</time>}
        <span>{award ? '★ award' : '§ certificate'}</span>
      </p>
      <h3>{item.meta.title}</h3>
      <p>{item.meta.description}</p>
      {cover && (
        <button
          type="button"
          onClick={() => setOpen(Math.max(0, photos.indexOf(cover)))}
          className="milestone-photo"
          aria-label={`View ${photos.length > 1 ? `${photos.length} photos` : 'photo'} for ${item.meta.title}`}
        >
          <img src={cover.path} alt="" loading="lazy" className={award ? undefined : 'object-top'} />
          <span>{photos.length > 1 ? `[ ${photos.length} photos ]` : '[ view ]'}</span>
        </button>
      )}
      {open !== null && createPortal(
        <Lightbox title={item.meta.title} images={photos} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />,
        document.body,
      )}
    </article>
  );
}
