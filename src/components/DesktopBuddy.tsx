import React, { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useSystem } from '../system';
import { SECRETS, getFoundSecrets } from '../lib/secrets';
import { GAME_LIST } from '../lib/arcade';
import { homeTime } from '../lib/live';

const QUIPS = [
  () => 'Have you tried the terminal? Type "help".',
  () => 'Right-click the desktop. Go on.',
  () => `The Arcade has ${GAME_LIST.length} games. With sound!`,
  () => `It's ${homeTime(new Date())} in Kathmandu right now.`,
  () => 'Short on time? The Quick View has everything on one page.',
  () => 'Click on the desktop. The stars like it.',
];

const IDLE_MS = 70000;
const SHOW_MS = 7000;

export const DesktopBuddy: React.FC<{ darkMode: boolean }> = ({ darkMode }) => {
  const { play } = useSystem();
  const [message, setMessage] = useState<string | null>(null);
  const [hidden, setHidden] = useState(false);
  const [poke, setPoke] = useState(0);
  const pupils = useRef<SVGGElement>(null);
  const body = useRef<HTMLButtonElement>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const say = useCallback((text: string) => {
    setMessage(text);
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setMessage(null), SHOW_MS);
  }, []);

  const hint = useCallback(() => {
    const found = getFoundSecrets();
    const left = SECRETS.filter(s => !found.includes(s.id));
    if (!left.length) return 'You found every secret. I have nothing left to teach you.';
    const s = left[Math.floor(Math.random() * left.length)];
    return `Psst… ${s.hint}`;
  }, []);

  useEffect(() => {
    const intro = setTimeout(() => say("Hi, I'm Bit! Click me for a secret hint."), 9000);
    const idle = setInterval(() => {
      say(Math.random() < 0.5 ? hint() : QUIPS[Math.floor(Math.random() * QUIPS.length)]());
    }, IDLE_MS);
    return () => {
      clearTimeout(intro);
      clearInterval(idle);
      if (hideTimer.current) clearTimeout(hideTimer.current);
    };
  }, [say, hint]);

  // Eyes follow the cursor; mutate the SVG directly to avoid re-rendering on every move.
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const rect = body.current?.getBoundingClientRect();
      if (!rect || !pupils.current) return;
      const dx = e.clientX - (rect.left + rect.width / 2);
      const dy = e.clientY - (rect.top + rect.height * 0.45);
      const d = Math.hypot(dx, dy) || 1;
      const reach = Math.min(1, d / 300) * 2.2;
      pupils.current.setAttribute('transform', `translate(${((dx / d) * reach).toFixed(2)} ${((dy / d) * reach).toFixed(2)})`);
    };
    window.addEventListener('pointermove', onMove);
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  if (hidden) return null;

  return (
    <div className="relative flex items-center">
      {message && (
        <div
          key={message}
          onClick={e => e.stopPropagation()}
          className={`absolute bottom-[46px] left-0 w-max max-w-[240px] pl-3 pr-7 py-2 rounded-xl rounded-bl-sm text-[11.5px] leading-snug shadow-xl glass-panel animate-slide-up ${
            darkMode ? 'glass-panel-dark text-gray-100' : 'glass-panel-light text-gray-800'
          }`}
        >
          {message}
          <button onClick={() => setMessage(null)} className="absolute top-1.5 right-1.5 opacity-50 hover:opacity-100" title="Dismiss">
            <X size={11} />
          </button>
          <button
            onClick={() => setHidden(true)}
            className="block mt-1 text-[9.5px] opacity-50 hover:opacity-100 hover:underline"
          >
            Hide Bit
          </button>
        </div>
      )}
      <button
        ref={body}
        onClick={e => {
          e.stopPropagation();
          play('click');
          setPoke(p => p + 1);
          say(hint());
        }}
        className="animate-buddy-bob drop-shadow-[0_3px_5px_rgba(0,0,0,0.4)] hover:scale-110 transition-transform"
        title="Bit — click for a hint"
      >
        <svg key={poke} viewBox="0 0 48 52" width="28" height="30" className={poke ? 'animate-buddy-poke' : ''}>
          <line x1="24" y1="9" x2="24" y2="3" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
          <circle cx="24" cy="3" r="2.6" className="animate-pulse" fill="var(--color-win11-blue)" />
          <rect x="6" y="9" width="36" height="28" rx="9" fill={darkMode ? '#e5e7eb' : '#f8fafc'} stroke="#94a3b8" strokeWidth="1" />
          <rect x="10" y="13" width="28" height="19" rx="6" fill="#0b1020" />
          <g className="animate-buddy-blink" style={{ transformOrigin: '24px 22px' }}>
            <g ref={pupils}>
              <circle cx="18" cy="22" r="3" fill="var(--color-win11-blue)" />
              <circle cx="30" cy="22" r="3" fill="var(--color-win11-blue)" />
            </g>
          </g>
          <path d="M20 28 Q24 30.5 28 28" stroke="var(--color-win11-blue)" strokeWidth="1.4" fill="none" strokeLinecap="round" />
          <rect x="15" y="38" width="18" height="10" rx="4" fill={darkMode ? '#cbd5e1' : '#e2e8f0'} stroke="#94a3b8" strokeWidth="1" />
          <circle cx="24" cy="43" r="1.6" fill="var(--color-win11-blue)" />
        </svg>
      </button>
    </div>
  );
};
