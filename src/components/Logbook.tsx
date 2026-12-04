import { useMemo, useState } from 'react';
import { Award, ScrollText } from 'lucide-react';
import { loadAchievements, type AchievementItem } from '../contentLoader';
import { Lightbox } from './Lightbox';
import { SectionHeading } from './SectionHeading';

const isThumb = (name: string) => /^thumb\./i.test(name);

function gallery(item: AchievementItem) {
  const images = item.mediaFiles.filter(m => m.type === 'image');
  const cover = images.find(m => isThumb(m.name)) ?? images[0];
  const photos = images.filter(m => !isThumb(m.name));
  return { cover, photos: photos.length ? photos : images };
}

export function Logbook() {
  const items = useMemo(() => loadAchievements(), []);
  const years = useMemo(() => {
    const groups = new Map<string, AchievementItem[]>();
    for (const item of items) {
      const year = item.meta.date?.slice(0, 4) ?? 'Undated';
      groups.set(year, [...(groups.get(year) ?? []), item]);
    }
    return [...groups.entries()].sort(([a], [b]) => b.localeCompare(a));
  }, [items]);

  const [open, setOpen] = useState<{ item: AchievementItem; index: number } | null>(null);

  if (!items.length) return null;

  return (
    <section id="logbook" className="scroll-mt-20 px-5 py-28 sm:px-8 sm:py-36">
      <div className="mx-auto max-w-6xl">
        <SectionHeading index="02" kicker="Awards & certificates" title="Logbook" />

        <div className="space-y-16">
          {years.map(([year, entries]) => (
            <div key={year} className="grid gap-6 md:grid-cols-[8rem_minmax(0,1fr)]">
              <p className="font-display text-4xl italic text-paper/40 md:sticky md:top-24 md:self-start">{year}</p>
              <ul className="relative space-y-4 border-l border-white/10 pl-6 sm:pl-8">
                {entries.map(item => {
                  const { cover, photos } = gallery(item);
                  const Icon = item.meta.category === 'award' ? Award : ScrollText;
                  return (
                    <li key={item.id} className="group relative">
                      <span className="absolute -left-[1.85rem] top-6 h-2 w-2 rounded-full bg-star shadow-[0_0_12px_2px_rgba(246,201,122,0.5)] sm:-left-[2.35rem]" aria-hidden="true" />
                      <article className="flex flex-col gap-5 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-5 transition-colors hover:border-white/15 sm:flex-row sm:p-6">
                        <div className="min-w-0 flex-1">
                          <p className="mb-2 inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-widest text-star/90">
                            <Icon className="h-3.5 w-3.5" />
                            {item.meta.category === 'award' ? 'Award' : 'Certificate'}
                          </p>
                          <h3 className="font-display text-2xl leading-tight text-paper sm:text-3xl">{item.meta.title}</h3>
                          <p className="mt-2 max-w-prose text-[15px] leading-relaxed text-paper/65">{item.meta.description}</p>
                        </div>
                        {cover && (
                          <button
                            type="button"
                            onClick={() => setOpen({ item, index: Math.max(0, photos.indexOf(cover)) })}
                            className="relative h-36 shrink-0 overflow-hidden rounded-xl sm:h-32 sm:w-44"
                            aria-label={`View ${photos.length > 1 ? `${photos.length} photos` : 'photo'} for ${item.meta.title}`}
                          >
                            <img src={cover.path} alt="" loading="lazy" className="h-full w-full object-cover opacity-80 transition duration-500 group-hover:scale-105 group-hover:opacity-100" />
                            {photos.length > 1 && (
                              <span className="absolute bottom-2 right-2 rounded-full bg-black/60 px-2 py-0.5 font-mono text-[10px] text-paper">+{photos.length}</span>
                            )}
                          </button>
                        )}
                      </article>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {open && (
        <Lightbox
          title={open.item.meta.title}
          images={gallery(open.item).photos}
          index={open.index}
          onIndex={index => setOpen(o => (o ? { ...o, index } : o))}
          onClose={() => setOpen(null)}
        />
      )}
    </section>
  );
}
