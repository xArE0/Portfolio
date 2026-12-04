import { launchMeteors } from '../lib/meteors';

export function Footer() {
  return (
    <footer className="px-5 pb-10 pt-24 sm:px-8">
      <div className="mx-auto flex max-w-6xl flex-col justify-between gap-4 border-t border-white/[0.06] pt-6 font-mono text-[11px] text-muted sm:flex-row">
        <p>© {new Date().getFullYear()} Avishek Shrestha · built at night with React, TypeScript &amp; Tailwind</p>
        <button type="button" onClick={() => launchMeteors(12)} className="text-left hover:text-star sm:text-right">
          v2 · psst — try the konami code ✦
        </button>
      </div>
    </footer>
  );
}
