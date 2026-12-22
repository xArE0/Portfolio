import type { RefObject } from 'react';
import type { Branch } from '../branches';

interface BranchesProps {
  ref: RefObject<HTMLUListElement | null>;
  branches: Branch[];
  onHot: (index: number) => void;
  onOpen: (branch: Branch) => void;
}

/** One button per branch. The scene moves them onto its lamps; without it they are a plain list. */
export function Branches({ ref, branches, onHot, onOpen }: BranchesProps) {
  return (
    <ul ref={ref} className="branches">
      {branches.map((b, i) => (
        <li key={b.id}>
          <button
            type="button"
            className="branch"
            aria-label={`${b.label}. ${b.hint}`}
            onClick={() => onOpen(b)}
            onPointerEnter={() => onHot(i)}
            onPointerLeave={() => onHot(-1)}
            onFocus={() => onHot(i)}
            onBlur={() => onHot(-1)}
          >
            <span>{b.label}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
