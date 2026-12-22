import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Branch } from '../branches';

/** A full screen opened from a branch of the summit tree. */
export function Screen({ branch, onClose }: { branch: Branch; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  // what was pressed to get here; read before anything inside takes the focus
  const [previous] = useState(() => document.activeElement as HTMLElement | null);

  useEffect(() => {
    const page = document.getElementById('root');
    const overflow = document.body.style.overflow;
    if (!ref.current?.contains(document.activeElement)) ref.current?.focus();
    page?.setAttribute('inert', '');
    document.body.style.overflow = 'hidden';
    return () => {
      page?.removeAttribute('inert');
      document.body.style.overflow = overflow;
      previous?.focus({ preventScroll: true });
    };
  }, [previous]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return createPortal(
    <div ref={ref} role="dialog" aria-modal="true" aria-label={branch.label} tabIndex={-1} className="screen">
      <div className="screen-bar">
        <button type="button" onClick={onClose}><span aria-hidden="true">←</span> Back to the tree</button>
        <p className="screen-title">{branch.label}</p>
      </div>
      <branch.Screen onClose={onClose} />
    </div>,
    document.body,
  );
}
