import React, { useState, useEffect } from 'react';
import { Cloud, Sun, Moon, CloudSun, CloudFog, CloudDrizzle, CloudRain, CloudSnow, CloudLightning, GitBranch, Star, Zap, Quote, Code, Briefcase, Clock, ExternalLink, type LucideIcon } from 'lucide-react';
import { fetchGitHubActivity, fetchWeather, homeTime, timeAgo, useNow, useRemote, type WeatherKind } from '../lib/live';
import { CONTACT } from '../lib/contact';

interface WidgetsPanelProps {
  isOpen: boolean;
  isClosing: boolean;
  darkMode: boolean;
}

const devQuotes = [
  { text: "First, solve the problem. Then, write the code.", author: "John Johnson" },
  { text: "Code is like humor. When you have to explain it, it's bad.", author: "Cory House" },
  { text: "Simplicity is the soul of efficiency.", author: "Austin Freeman" },
  { text: "Make it work, make it right, make it fast.", author: "Kent Beck" },
  { text: "Any fool can write code that a computer can understand. Good programmers write code that humans can understand.", author: "Martin Fowler" },
  { text: "The best error message is the one that never shows up.", author: "Thomas Fuchs" },
  { text: "Programming isn't about what you know; it's about what you can figure out.", author: "Chris Pine" },
];

const WEATHER_ICONS: Record<WeatherKind, { icon: LucideIcon; color: string }> = {
  clear: { icon: Sun, color: '#f59e0b' },
  partly: { icon: CloudSun, color: '#fbbf24' },
  cloudy: { icon: Cloud, color: '#94a3b8' },
  fog: { icon: CloudFog, color: '#a1a1aa' },
  drizzle: { icon: CloudDrizzle, color: '#60a5fa' },
  rain: { icon: CloudRain, color: '#3b82f6' },
  snow: { icon: CloudSnow, color: '#7dd3fc' },
  storm: { icon: CloudLightning, color: '#a78bfa' },
};

export const WidgetsPanel: React.FC<WidgetsPanelProps> = ({ isOpen, isClosing, darkMode }) => {
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [animateIntro, setAnimateIntro] = useState(true);
  const visible = isOpen || isClosing;
  const weather = useRemote(fetchWeather, visible);
  const github = useRemote(fetchGitHubActivity, visible);
  const now = useNow(30000);

  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        setAnimateIntro(false);
      }, 800);
      return () => {
        clearTimeout(timer);
        setAnimateIntro(true);
      };
    }
  }, [isOpen]);

  useEffect(() => {
    const timer = setInterval(() => {
      setQuoteIdx(prev => (prev + 1) % devQuotes.length);
    }, 8000);
    return () => clearInterval(timer);
  }, []);

  if (!isOpen && !isClosing) return null;

  const w = weather.status === 'ready' ? weather.data : null;
  const { icon: WeatherIcon, color: weatherColor } = w ? (w.kind === 'clear' && !w.isDay ? { icon: Moon, color: '#c4b5fd' } : WEATHER_ICONS[w.kind]) : WEATHER_ICONS.cloudy;
  const muted = darkMode ? 'text-gray-500' : 'text-gray-400';
  const quote = devQuotes[quoteIdx];

  const cardClass = `rounded-xl p-4 border transition-all duration-200 ${darkMode
      ? 'bg-[rgba(30,30,30,0.8)] border-neutral-700/50 hover:border-neutral-600'
      : 'bg-white/80 border-gray-200 hover:border-gray-300'
    }`;

  return (
    <div
      style={{ zIndex: 997 }}
      onClick={e => e.stopPropagation()}
      className={`absolute left-0 top-0 bottom-12 w-[340px] sm:w-[380px] overflow-y-auto p-4 glass-panel ${darkMode ? 'glass-panel-dark' : 'glass-panel-light'
        } ${isClosing ? 'animate-widgets-out' : 'animate-widgets-in'}`}
    >
      <div className="mb-4 px-1">
        <h2 className="text-base font-semibold">Widgets</h2>
      </div>
      <div
        className={`${cardClass} mb-3 ${animateIntro ? 'animate-widget-card' : ''}`}
        style={{ animationDelay: '0.05s' }}
      >
        <div className="flex items-center justify-between mb-3">
          <span className={`text-[10px] font-bold uppercase tracking-wider ${darkMode ? 'text-gray-500' : 'text-gray-400'
            }`}>
            Kathmandu, right now
          </span>
          <span className={`text-[10px] font-mono ${muted}`} title="Avishek's local time">{homeTime(now)}</span>
        </div>
        <div className="flex items-center gap-4">
          <div
            className="w-14 h-14 rounded-xl flex items-center justify-center"
            style={{ backgroundColor: weatherColor + '15' }}
          >
            <WeatherIcon size={28} style={{ color: weatherColor }} className={weather.status === 'loading' ? 'animate-pulse' : ''} />
          </div>
          <div>
            <div className="text-2xl font-bold">{w ? `${w.temp}°C` : weather.status === 'loading' ? '—' : 'N/A'}</div>
            <div className={`text-[11px] ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
              {w ? `${w.label} • Feels like ${w.feels}°C` : weather.status === 'loading' ? 'Checking the sky…' : 'Weather is unavailable right now'}
            </div>
          </div>
        </div>
      </div>
      <div
        className={`${cardClass} mb-3 ${animateIntro ? 'animate-widget-card' : ''}`}
        style={{ animationDelay: '0.1s' }}
      >
        <div className="flex items-center justify-between mb-3">
          <span className={`text-[10px] font-bold uppercase tracking-wider ${darkMode ? 'text-gray-500' : 'text-gray-400'
            }`}>
            Quick Stats
          </span>
          <Zap size={12} className="text-amber-500" />
        </div>
        <div className="grid grid-cols-3 gap-3">
          {[
            { icon: Clock, value: '2+', label: 'Years Exp', color: '#0078d4' },
            { icon: Briefcase, value: '10+', label: 'Projects', color: '#10b981' },
            { icon: Code, value: '15+', label: 'Technologies', color: '#8b5cf6' },
          ].map((stat, i) => (
            <div key={i} className="flex flex-col items-center text-center gap-1.5">
              <div
                className="w-10 h-10 rounded-lg flex items-center justify-center"
                style={{ backgroundColor: stat.color + '15' }}
              >
                <stat.icon size={18} style={{ color: stat.color }} />
              </div>
              <div className="font-bold text-sm">{stat.value}</div>
              <div className={`text-[9px] ${darkMode ? 'text-gray-500' : 'text-gray-400'}`}>
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div
        className={`${cardClass} mb-3 ${animateIntro ? 'animate-widget-card' : ''}`}
        style={{ animationDelay: '0.15s' }}
      >
        <div className="flex items-center justify-between mb-3">
          <span className={`text-[10px] font-bold uppercase tracking-wider ${darkMode ? 'text-gray-500' : 'text-gray-400'
            }`}>
            GitHub Activity
          </span>
          <GitBranch size={12} className="text-emerald-500" />
        </div>
        <div className="flex flex-col gap-2">
          {github.status === 'loading' && [0, 1, 2].map(i => (
            <div key={i} className={`h-8 rounded-lg animate-pulse ${darkMode ? 'bg-neutral-800/60' : 'bg-gray-100'}`} />
          ))}
          {github.status === 'ready' && github.data.slice(0, 5).map((item, idx) => (
            <a
              key={item.id}
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className={`flex items-start gap-2.5 px-2 py-1.5 rounded-lg transition-colors ${darkMode ? 'hover:bg-neutral-800/60' : 'hover:bg-gray-50'
                }`}
            >
              <div className="mt-1">
                <div className={`w-2 h-2 rounded-full ${idx === 0 ? 'bg-emerald-500 shadow-[0_0_6px_#10b981]' : (darkMode ? 'bg-neutral-600' : 'bg-gray-300')
                  }`} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="font-semibold text-[11px] truncate">{item.repo}</span>
                  <span className={`text-[9px] shrink-0 ${muted}`}>{timeAgo(item.time)}</span>
                </div>
                <div className={`text-[10px] truncate ${muted}`}>
                  {item.action}{item.detail ? ` — ${item.detail}` : ''}
                </div>
              </div>
            </a>
          ))}
          {((github.status === 'ready' && github.data.length === 0) || github.status === 'error') && (
            <div className={`text-[11px] px-2 py-1 ${muted}`}>
              {github.status === 'error' ? "Couldn't reach GitHub right now." : 'No public activity in the last 90 days.'}
            </div>
          )}
          <a
            href={CONTACT.github}
            target="_blank"
            rel="noopener noreferrer"
            className="self-start flex items-center gap-1 px-2 text-[10px] text-win11-blue hover:underline"
          >
            View profile <ExternalLink size={10} />
          </a>
        </div>
      </div>
      <div
        className={`${cardClass} mb-3 ${animateIntro ? 'animate-widget-card' : ''}`}
        style={{ animationDelay: '0.2s' }}
      >
        <div className="flex items-center justify-between mb-3">
          <span className={`text-[10px] font-bold uppercase tracking-wider ${darkMode ? 'text-gray-500' : 'text-gray-400'
            }`}>
            Dev Quote
          </span>
          <Quote size={12} className="text-cyan-500" />
        </div>
        <div key={quoteIdx} className="animate-fade-in">
          <p className={`text-[12px] italic leading-relaxed mb-2 ${darkMode ? 'text-gray-300' : 'text-gray-600'
            }`}>
            "{quote.text}"
          </p>
          <div className="flex items-center gap-1.5">
            <Star size={10} className="text-amber-500" />
            <span className={`text-[10px] font-medium ${darkMode ? 'text-gray-500' : 'text-gray-400'
              }`}>
              — {quote.author}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
