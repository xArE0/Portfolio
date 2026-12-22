import { useCallback, useEffect, useRef, useState } from 'react';
import { BRANCHES, type Branch } from '../branches';

const named = () => BRANCHES.find(b => `#${b.id}` === window.location.hash) ?? null;

/** The open branch, kept in the address so the browser's Back button closes it. */
export function useBranch() {
  const [open, setOpen] = useState(named);
  const pushed = useRef(false);

  useEffect(() => {
    const read = () => {
      pushed.current = false;
      setOpen(named());
    };
    window.addEventListener('popstate', read);
    return () => window.removeEventListener('popstate', read);
  }, []);

  const show = useCallback((branch: Branch) => {
    try {
      history.pushState(null, '', `#${branch.id}`);
      pushed.current = true;
    } catch {
      // a sandboxed page can't change its address; the screen still opens
    }
    setOpen(branch);
  }, []);

  const close = useCallback(() => {
    setOpen(null);
    if (pushed.current) {
      pushed.current = false;
      history.back();
    } else if (named()) {
      history.replaceState(null, '', '#tree');
      document.getElementById('tree')?.scrollIntoView({ behavior: 'instant' });
    }
  }, []);

  return [open, show, close] as const;
}
