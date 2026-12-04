import { litPath, type MoonPhase } from '../lib/moon';

interface MoonProps {
  moon: MoonPhase;
  size?: number;
  onClick?: () => void;
}

export function Moon({ moon, size = 120, onClick }: MoonProps) {
  const r = 50;
  return (
    <button
      type="button"
      onClick={onClick}
      className="moon group relative block rounded-full focus-visible:outline-offset-8"
      style={{ width: size, height: size }}
      aria-label={`${moon.name}, ${Math.round(moon.illumination * 100)}% lit. Click to make a wish.`}
      title="Make a wish"
    >
      <svg viewBox="-60 -60 120 120" className="h-full w-full overflow-visible" aria-hidden="true">
        <defs>
          <radialGradient id="moon-glow">
            <stop offset="55%" stopColor="#fff3d6" stopOpacity={0.18 * moon.illumination + 0.04} />
            <stop offset="100%" stopColor="#fff3d6" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="moon-lit" cx="35%" cy="35%">
            <stop offset="0%" stopColor="#fffaf0" />
            <stop offset="100%" stopColor="#e9dcc0" />
          </radialGradient>
        </defs>
        <circle r="60" fill="url(#moon-glow)" />
        <circle r={r} fill="#1b1d26" />
        <path d={litPath(moon.phase, r)} fill="url(#moon-lit)" />
        <g fill="#000" opacity="0.07">
          <circle cx="-14" cy="-12" r="9" />
          <circle cx="16" cy="10" r="6" />
          <circle cx="-4" cy="20" r="4" />
          <circle cx="20" cy="-20" r="3.5" />
        </g>
      </svg>
    </button>
  );
}
