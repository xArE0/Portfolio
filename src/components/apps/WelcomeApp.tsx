import React, { useEffect, useState } from 'react';
import { FolderOpen, Gamepad2, Sparkles, Zap, MousePointerClick, Terminal, type LucideIcon } from 'lucide-react';
import { useSystem } from '../../system';
import { usePersistentState } from '../../hooks/usePersistentState';
import { PROFILE_IMAGE } from '../../lib/wallpapers';
import { SECRETS, useFoundSecrets } from '../../lib/secrets';
import { GAME_LIST } from '../../lib/arcade';
import { showSettingsTab } from '../../lib/settingsNav';
import { loadProjects } from '../../contentLoader';

const ROLES = [
  'I build full-stack web apps.',
  'I ship Android apps.',
  'I turn data into answers.',
  'I hide secrets in websites.',
];

const Typewriter: React.FC<{ lines: string[] }> = ({ lines }) => {
  const [state, setState] = useState({ line: 0, len: 0, deleting: false });
  const text = lines[state.line];

  useEffect(() => {
    const done = !state.deleting && state.len === text.length;
    const empty = state.deleting && state.len === 0;
    const delay = done ? 1600 : empty ? 300 : state.deleting ? 28 : 55;
    const t = setTimeout(() => {
      setState(s => {
        if (done) return { ...s, deleting: true };
        if (empty) return { line: (s.line + 1) % lines.length, len: 0, deleting: false };
        return { ...s, len: s.len + (s.deleting ? -1 : 1) };
      });
    }, delay);
    return () => clearTimeout(t);
  }, [state, text, lines.length]);

  return (
    <span>
      {text.slice(0, state.len)}
      <span className="inline-block w-[2px] h-[1em] -mb-[2px] ml-0.5 bg-win11-blue animate-caret" />
    </span>
  );
};

export const WelcomeApp: React.FC<{ darkMode: boolean }> = ({ darkMode }) => {
  const { openApp, closeApp, deviceType } = useSystem();
  const [onStartup, setOnStartup] = usePersistentState('welcome.startup', true);
  const found = useFoundSecrets();
  const projects = loadProjects().length;
  const mobile = deviceType === 'mobile';

  const go = (id: string) => {
    closeApp('welcome');
    setTimeout(() => openApp(id), 150);
  };

  const actions: { label: string; sub: string; Icon: LucideIcon; tint: string; onClick: () => void }[] = [
    { label: 'Projects', sub: `${projects} things I've built`, Icon: FolderOpen, tint: 'from-yellow-500/25 to-amber-500/5 text-yellow-400', onClick: () => go('explorer') },
    { label: 'Quick View', sub: 'The one-page résumé', Icon: Zap, tint: 'from-sky-500/25 to-blue-500/5 text-sky-400', onClick: () => go('summary') },
    { label: 'Arcade', sub: `${GAME_LIST.length} games, with sound`, Icon: Gamepad2, tint: 'from-pink-500/25 to-fuchsia-500/5 text-pink-400', onClick: () => go('arcade') },
    {
      label: 'Secrets',
      sub: `${found.length}/${SECRETS.length} found`,
      Icon: Sparkles,
      tint: 'from-violet-500/25 to-purple-500/5 text-violet-400',
      onClick: () => {
        showSettingsTab('secrets');
        go('settings');
      },
    },
  ];

  const muted = darkMode ? 'text-gray-400' : 'text-gray-500';

  return (
    <div className={`relative flex flex-col h-full w-full overflow-y-auto select-none ${darkMode ? 'bg-[#15151c] text-[#e6e6e6]' : 'bg-[#f7f7fa] text-gray-800'}`}>
      <div className="absolute inset-x-0 top-0 h-40 pointer-events-none opacity-60" style={{ background: 'radial-gradient(ellipse at 20% 0%, color-mix(in srgb, var(--color-win11-blue) 45%, transparent), transparent 70%)' }} />

      <div className={`relative flex ${mobile ? 'flex-col items-center text-center pt-8' : 'items-center'} gap-5 px-7 pt-7 pb-4`}>
        <div className="relative shrink-0 animate-slide-up">
          <img src={PROFILE_IMAGE} alt="Avishek Shrestha" className="w-24 h-24 rounded-full object-cover ring-4 ring-win11-blue/60 shadow-xl" />
          <span className="absolute bottom-1.5 right-1.5 w-4 h-4 rounded-full bg-emerald-500 border-2 border-[#15151c]" title="Online" />
        </div>
        <div className="min-w-0 animate-slide-up" style={{ animationDelay: '80ms' }}>
          <div className={`text-[11px] uppercase tracking-[0.2em] ${muted}`}>Welcome to PortfolioOS</div>
          <h1 className="text-2xl font-bold mt-1">
            Hi, I'm Avishek <span className="inline-block origin-[70%_70%] animate-wave">👋</span>
          </h1>
          <div className="text-[15px] mt-1.5 font-medium text-win11-blue min-h-[1.5em]">
            <Typewriter lines={ROLES} />
          </div>
          <p className={`text-xs mt-2 leading-relaxed ${muted}`}>
            This portfolio is a tiny operating system. Everything works — open apps, {mobile ? 'switch between them' : 'drag windows'}, play games, and see if you can find all {SECRETS.length} secrets.
          </p>
        </div>
      </div>

      <div className={`relative grid ${mobile ? 'grid-cols-2' : 'grid-cols-4'} gap-2.5 px-7 py-2`}>
        {actions.map((a, i) => (
          <button
            key={a.label}
            onClick={a.onClick}
            style={{ animationDelay: `${160 + i * 60}ms` }}
            className={`group text-left p-3 rounded-xl border bg-gradient-to-br ${a.tint} transition-all hover:-translate-y-0.5 hover:shadow-lg animate-slide-up opacity-0 ${
              darkMode ? 'border-white/10 hover:border-white/25' : 'border-black/10 hover:border-black/20'
            }`}
          >
            <a.Icon size={20} className="mb-2 group-hover:scale-110 transition-transform" />
            <div className={`font-semibold text-[12px] ${darkMode ? 'text-white' : 'text-gray-900'}`}>{a.label}</div>
            <div className={`text-[10px] ${muted}`}>{a.sub}</div>
          </button>
        ))}
      </div>

      <div className={`relative mt-auto px-7 py-3 flex ${mobile ? 'flex-col gap-2' : 'items-center justify-between'} text-[10px] border-t ${darkMode ? 'border-white/5' : 'border-black/5'} ${muted}`}>
        {mobile ? (
          <span>Tip: the terminal has more commands than you'd think.</span>
        ) : (
          <span className="flex items-center gap-3">
            <span className="flex items-center gap-1"><MousePointerClick size={11} /> Right-click the desktop</span>
            <span className="flex items-center gap-1"><Terminal size={11} /> Ctrl+Alt+T, then type <code className="font-mono">help</code></span>
          </span>
        )}
        <label className="flex items-center gap-1.5 cursor-pointer">
          <input type="checkbox" checked={onStartup} onChange={e => setOnStartup(e.target.checked)} className="accent-[var(--color-win11-blue)]" />
          Show on startup
        </label>
      </div>
    </div>
  );
};
