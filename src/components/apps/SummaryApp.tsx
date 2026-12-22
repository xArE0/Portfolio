import React from 'react';
import { Mail, MapPin, ExternalLink, Award, BadgeCheck, ArrowRight, Monitor } from 'lucide-react';
import { useSystem } from '../../system';
import { CONTACT } from '../../lib/contact';
import { PROFILE_IMAGE } from '../../lib/wallpapers';
import { loadAchievements, loadProjects } from '../../contentLoader';
import { Github, Linkedin } from '../icons';

const SKILLS: [string, string[]][] = [
  ['Frontend', ['React', 'TypeScript', 'Tailwind CSS', 'PHP']],
  ['Backend', ['Python', 'Django', 'FastAPI', 'Laravel', 'REST APIs']],
  ['Data', ['PostgreSQL', 'MySQL', 'MongoDB', 'Data visualization']],
  ['Also', ['Android', 'Machine learning', 'Docker']],
];

const PLACEHOLDER_HOSTS = ['github.com', 'www.github.com', 'example.com', 'www.example.com'];

/** Skips bare-domain placeholder links so recruiters never land on a generic page. */
const isRealLink = (url?: string) => {
  if (!url) return false;
  try {
    const u = new URL(url);
    return !(PLACEHOLDER_HOSTS.includes(u.hostname) && u.pathname.replace(/\/+$/, '') === '');
  } catch {
    return false;
  }
};

export const SummaryApp: React.FC<{ darkMode: boolean }> = ({ darkMode }) => {
  const { closeApp, deviceType } = useSystem();
  const projects = loadProjects();
  const achievements = loadAchievements();
  const mobile = deviceType === 'mobile';

  const muted = darkMode ? 'text-gray-400' : 'text-gray-500';
  const card = `rounded-xl border p-4 ${darkMode ? 'bg-white/[0.03] border-white/10' : 'bg-white border-gray-200'}`;
  const chip = `px-2 py-0.5 rounded-full text-[10px] font-medium ${darkMode ? 'bg-white/10 text-gray-200' : 'bg-gray-100 text-gray-700'}`;
  const heading = `text-[10px] font-bold uppercase tracking-[0.18em] mb-2.5 ${muted}`;
  const linkBtn = `flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[11px] font-medium transition-colors ${
    darkMode ? 'border-white/15 hover:bg-white/10' : 'border-gray-300 hover:bg-gray-100'
  }`;

  const openCertificate = (id: string) => {
    window.location.assign(`#certificate/${encodeURIComponent(id)}`);
  };

  return (
    <div className={`h-full w-full overflow-y-auto select-text ${darkMode ? 'bg-[#121217] text-[#e6e6e6]' : 'bg-[#f5f5f7] text-gray-800'}`}>
      <div className="max-w-[720px] mx-auto px-5 py-6 flex flex-col gap-4 text-xs">
        <header className={`flex ${mobile ? 'flex-col items-center text-center' : 'items-center'} gap-4 animate-slide-up`}>
          <img src={PROFILE_IMAGE} alt="Avishek Shrestha" className="w-20 h-20 rounded-2xl object-cover shadow-lg" />
          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-bold">Avishek Shrestha</h1>
            <div className="text-sm text-win11-blue font-medium">Full-Stack Software Developer</div>
            <div className={`flex items-center gap-1 mt-1 ${mobile ? 'justify-center' : ''} ${muted}`}>
              <MapPin size={11} /> {CONTACT.location}
            </div>
          </div>
          <div className={`flex flex-wrap gap-1.5 ${mobile ? 'justify-center' : 'flex-col items-stretch'}`}>
            <a href={`mailto:${CONTACT.email}`} className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full bg-win11-blue text-white text-[11px] font-semibold hover:bg-win11-blue-light transition-colors">
              <Mail size={12} /> Email me
            </a>
            <div className="flex gap-1.5">
              <a href={CONTACT.github} target="_blank" rel="noopener noreferrer" className={linkBtn}><Github size={12} /> GitHub</a>
              <a href={CONTACT.linkedin} target="_blank" rel="noopener noreferrer" className={linkBtn}><Linkedin size={12} /> LinkedIn</a>
            </div>
          </div>
        </header>

        <section className={`${card} animate-slide-up`} style={{ animationDelay: '60ms' }}>
          <div className={heading}>About</div>
          <p className="leading-relaxed text-[12.5px]">
            Developer with a Computer Engineering background who likes building the whole solution — web apps, Android apps,
            and the data and machine-learning work behind them. Most at home with React and TypeScript on the front end and
            Python (Django, FastAPI) or Laravel on the back end.
          </p>
          {achievements.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-3">
              {achievements.slice(0, 3).map(a => (
                <button key={a.id} onClick={() => openCertificate(a.id)} className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-500 text-[10.5px] font-semibold hover:bg-amber-500/25 transition-colors">
                  {a.meta.category === 'award' ? <Award size={11} /> : <BadgeCheck size={11} />}
                  {a.meta.title}{a.meta.date ? ` · ${a.meta.date}` : ''}
                </button>
              ))}
            </div>
          )}
        </section>

        <section className={`${card} animate-slide-up`} style={{ animationDelay: '120ms' }}>
          <div className={heading}>Skills</div>
          <div className="flex flex-col gap-2">
            {SKILLS.map(([group, items]) => (
              <div key={group} className="flex items-start gap-3">
                <span className={`w-16 shrink-0 text-[10.5px] pt-0.5 ${muted}`}>{group}</span>
                <div className="flex flex-wrap gap-1">
                  {items.map(s => <span key={s} className={chip}>{s}</span>)}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="animate-slide-up" style={{ animationDelay: '180ms' }}>
          <div className={`${heading} px-1`}>Projects</div>
          <div className={`grid ${mobile ? 'grid-cols-1' : 'grid-cols-2'} gap-3`}>
            {projects.map(p => {
              const cover = p.mediaFiles.find(m => m.type === 'image');
              const links = [
                isRealLink(p.meta.liveUrl) && { href: p.meta.liveUrl!, label: 'Live', Icon: ExternalLink },
                isRealLink(p.meta.githubUrl) && { href: p.meta.githubUrl!, label: 'Code', Icon: Github },
              ].filter(Boolean) as { href: string; label: string; Icon: React.FC<{ size?: number }> }[];
              return (
                <div key={p.id} className={`${card} flex flex-col gap-2 !p-0 overflow-hidden`}>
                  {cover && <img src={cover.path} alt="" className="w-full h-28 object-cover" />}
                  <div className="p-4 pt-3 flex flex-col gap-2 flex-1">
                    <div className="font-semibold text-[13px]">{p.meta.name}</div>
                    <p className={`leading-relaxed text-[11.5px] ${muted}`}>{p.meta.description}</p>
                    {p.meta.technologies && (
                      <div className="flex flex-wrap gap-1 mt-auto pt-1">
                        {p.meta.technologies.map(t => <span key={t} className={chip}>{t}</span>)}
                      </div>
                    )}
                    {links.length > 0 && (
                      <div className="flex gap-1.5 pt-1">
                        {links.map(l => (
                          <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" className={linkBtn}>
                            <l.Icon size={11} /> {l.label}
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {achievements.length > 0 && (
          <section className={`${card} animate-slide-up`} style={{ animationDelay: '240ms' }}>
            <div className={heading}>Achievements</div>
            <div className="flex flex-col">
              {achievements.map(a => (
                <button
                  key={a.id}
                  onClick={() => openCertificate(a.id)}
                  className={`flex items-center gap-3 px-2 py-2 -mx-2 rounded-lg text-left transition-colors ${darkMode ? 'hover:bg-white/5' : 'hover:bg-gray-50'}`}
                >
                  {a.meta.category === 'award' ? <Award size={14} className="text-amber-400 shrink-0" /> : <BadgeCheck size={14} className="text-sky-400 shrink-0" />}
                  <span className="flex-1 font-medium text-[12px]">{a.meta.title}</span>
                  {a.meta.date && <span className={`text-[10.5px] ${muted}`}>{a.meta.date}</span>}
                </button>
              ))}
            </div>
          </section>
        )}

        <footer className={`flex ${mobile ? 'flex-col' : 'items-center justify-between'} gap-3 px-1 py-2`}>
          <span className={muted}>Like what you see? I reply to every email.</span>
          {!mobile && (
            <button onClick={() => closeApp('summary')} className="flex items-center gap-1.5 text-win11-blue font-semibold hover:underline">
              <Monitor size={12} /> Explore the full desktop <ArrowRight size={12} />
            </button>
          )}
        </footer>
      </div>
    </div>
  );
};
