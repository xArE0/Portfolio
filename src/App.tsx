import { useCallback, useEffect, useRef, useState } from 'react';
import { BRANCHES } from './branches';
import { Branches } from './components/Branches';
import { Climb } from './components/Climb';
import { Job } from './components/Job';
import { Milestone } from './components/Milestone';
import { Project } from './components/Project';
import { SayHello } from './components/SayHello';
import { Screen } from './components/Screen';
import { Stop } from './components/Stop';
import { Timeline } from './components/Timeline';
import { loadJobs } from './contentLoader';
import { useBranch } from './lib/branch';
import { CONTACT } from './lib/contact';
import { launchMeteors } from './lib/meteors';
import type { BranchSpot } from './scene/engine';
import { kathmanduClock, useNow } from './lib/time';
import { achievementsAt, projectsAt, STACK, STOPS, type StopId } from './story';

const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];

declare global {
  interface Window {
    wish?: () => string;
  }
}

/** Anchors from earlier versions of the site. */
const OLD_HASHES: Record<string, StopId> = {
  projects: 'town',
  work: 'town',
  achievements: 'trail',
  certificate: 'chautara',
  logbook: 'trail',
  notepad: 'camp',
  about: 'camp',
  contact: 'summit',
};

const FLAG_COLOURS = ['blue', 'white', 'red', 'green', 'yellow'];
const FLAGS = STACK.map((group, g) => ({
  ...group,
  from: STACK.slice(0, g).reduce((sum, s) => sum + s.items.length, 0),
}));

const milestones = (stop: StopId) => achievementsAt(stop).map(a => <Milestone key={a.id} item={a} />);
const projects = (stop: StopId) => projectsAt(stop).map(p => <Project key={p.id} item={p} />);

export default function App() {
  const [stop, setStop] = useState(0);
  const [hot, setHot] = useState(-1);
  const [open, openBranch, closeBranch] = useBranch();
  const tree = useRef<HTMLUListElement>(null);
  const rail = useRef<HTMLElement>(null);
  const { time, status } = kathmanduClock(useNow());

  const onProgress = useCallback((progress: number) => {
    rail.current?.style.setProperty('--at', String(progress / (STOPS.length - 1)));
  }, []);

  // the buttons ride on the drawn branches
  const onTree = useCallback((spots: BranchSpot[], near: number) => {
    const list = tree.current;
    if (!list) return;
    list.toggleAttribute('data-near', near > 0.8);
    spots.forEach((spot, i) => {
      const item = list.children[i] as HTMLElement | undefined;
      item?.style.setProperty('translate', `${spot.x.toFixed(1)}px ${spot.y.toFixed(1)}px`);
    });
  }, []);

  useEffect(() => {
    const target = OLD_HASHES[window.location.hash.slice(1).split('/')[0]];
    if (target) {
      history.replaceState(null, '', `#${target}`);
      document.getElementById(target)?.scrollIntoView({ behavior: 'instant' });
    }
  }, []);

  useEffect(() => {
    let step = 0;
    const onKey = (e: KeyboardEvent) => {
      step = e.key === KONAMI[step] || e.key.toLowerCase() === KONAMI[step] ? step + 1 : e.key === KONAMI[0] ? 1 : 0;
      if (step === KONAMI.length) {
        step = 0;
        launchMeteors(24);
      }
    };
    window.addEventListener('keydown', onKey);
    window.wish = () => {
      launchMeteors(8);
      return 'Wish granted (probably). Now go read the source: https://github.com/xArE0/Portfolio';
    };
    console.log('%c@ hello, night owl.%c\nType wish() for a shooting star.', 'font: 700 18px monospace; color: #ffc766', 'color: #9aa3b8');
    return () => {
      window.removeEventListener('keydown', onKey);
      delete window.wish;
    };
  }, []);

  return (
    <>
      <a href="#town" className="skip">Skip to projects</a>
      <Climb onStop={setStop} onProgress={onProgress} onTree={onTree} hot={hot} paused={open !== null} />

      <header className="topbar">
        <a href="#top" className="topbar-name"><span aria-hidden="true">@ </span>{CONTACT.name}</a>
        <p className="topbar-clock">{time} in Kathmandu, {status}</p>
        <a href="#summit" className="topbar-hello">Say hello</a>
      </header>

      <main>
        <section id="top" aria-labelledby="name" className="valley">
          <h1 id="name">{CONTACT.name}</h1>
          <div className="valley-words">
            <p className="kicker">Full-stack developer · {CONTACT.location}</p>
            <p className="lead">
              I build complete solutions: web apps, Android apps and the data behind them.
              Most of it, honestly, after dark.
            </p>
            <a href="#trail" className="start">Start the climb <span aria-hidden="true">↓</span></a>
          </div>
        </section>

        <Stop id="trail" kicker="The trail" title="What I carry">
          <p>Prayer flags mark the way out of the valley. Each one here is a tool I build with.</p>
          <dl className="flags">
            {FLAGS.map(group => (
              <div key={group.area}>
                <dt>{group.area}</dt>
                {group.items.map((item, i) => (
                  <dd key={item} data-flag={FLAG_COLOURS[(group.from + i) % 5]}>{item}</dd>
                ))}
              </div>
            ))}
          </dl>
          {milestones('trail')}
        </Stop>

        <Stop id="chautara" kicker="The chautara" title="A place to set the load down">
          <p>A chautara is a stone seat under an old fig tree, built so walkers can rest.</p>
          {milestones('chautara')}
        </Stop>

        <Stop id="town" kicker="The hillside town" title="The lit windows">
          <p>A quiet hillside, almost everyone asleep. The lit windows are things I built.</p>
          {projects('town')}
          {milestones('town')}
        </Stop>

        <Stop id="storm" kicker="The storm" title="48 hours of wind">
          {milestones('storm')}
          <p className="aside">Keep climbing. It clears.</p>
        </Stop>

        <Stop id="camp" kicker="High camp" title="Hello, I’m Avishek">
          <img
            src="/assets/profile.jpg"
            alt="Avishek Shrestha in a grey blazer and cap, under a studio spotlight"
            className="portrait"
          />
          <p>
            I’m a full-stack developer from Kathmandu with a background in computer engineering.
            I like taking a problem all the way through: the interface people touch, the API behind it
            and the data underneath, whether that ends up on the web, on Android or in a model.
          </p>
          <p>
            Outside of work I play games, read tech blogs and build things for fun.
            There’s an arcade glowing in this tent because an earlier version of this site had one.
          </p>
          {loadJobs().map(j => <Job key={j.id} item={j} />)}
          {milestones('camp')}
          {projects('camp')}
        </Stop>

        <Stop id="summit" kicker="The summit, dawn" title="Say hello">
          <p>
            The next peaks don’t have names yet. I’m open to roles, freelance work and hackathon teams.
            The inbox is checked daily and, yes, sometimes nightly.
          </p>
          <SayHello />
          <a href="#tree" className="start">There’s a tree up here <span aria-hidden="true">↓</span></a>
          <footer>
            © {new Date().getFullYear()} {CONTACT.name}. Every scene is drawn in text, by code.{' '}
            <button type="button" onClick={() => launchMeteors(12)}>Make a wish *</button>
          </footer>
        </Stop>

        <section id="tree" aria-labelledby="tree-title" className="tree">
          <div className="tree-words">
            <p className="kicker">The tree at the top</p>
            <h2 id="tree-title" className="title">Pick a branch</h2>
            <p>Every lamp opens something to play with.</p>
          </div>
          <Branches ref={tree} branches={BRANCHES} onHot={setHot} onOpen={openBranch} />
        </section>
      </main>

      <Timeline stop={stop} bar={rail} />
      {open && <Screen key={open.id} branch={open} onClose={closeBranch} />}
    </>
  );
}
