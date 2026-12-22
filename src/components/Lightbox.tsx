import { useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { MediaFile } from '../contentLoader';

interface LightboxProps {
  title: string;
  images: MediaFile[];
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
}

export function Lightbox({ title, images, index, onIndex, onClose }: LightboxProps) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const count = images.length;
  const go = (d: number) => onIndex((index + d + count) % count);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' && count > 1) onIndex((index + 1) % count);
      if (e.key === 'ArrowLeft' && count > 1) onIndex((index - 1 + count) % count);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, count, onIndex, onClose]);

  const image = images[index];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex flex-col bg-ink/95 backdrop-blur-sm animate-[fade_200ms_ease-out]"
      onClick={onClose}
    >
      <div className="flex items-center justify-between px-5 py-4 text-sm text-paper/80" onClick={e => e.stopPropagation()}>
        <p className="font-mono text-sm text-paper">{title}</p>
        <div className="flex items-center gap-4">
          {count > 1 && <span className="whitespace-nowrap font-mono text-xs text-muted">{index + 1} / {count}</span>}
          <button ref={closeRef} type="button" onClick={onClose} className="rounded-full p-2 hover:bg-white/10" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>
      <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 pb-8 sm:px-16">
        <img
          key={image.path}
          src={image.path}
          alt={`${title}, image ${index + 1} of ${count}`}
          className="max-h-full max-w-full rounded-lg object-contain shadow-2xl animate-[fade_250ms_ease-out]"
          onClick={e => e.stopPropagation()}
        />
        {count > 1 && (
          <>
            <button type="button" onClick={e => { e.stopPropagation(); go(-1); }} className="absolute left-2 rounded-full bg-black/40 p-2.5 hover:bg-black/70 sm:left-5" aria-label="Previous image">
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button type="button" onClick={e => { e.stopPropagation(); go(1); }} className="absolute right-2 rounded-full bg-black/40 p-2.5 hover:bg-black/70 sm:right-5" aria-label="Next image">
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
