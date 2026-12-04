import { SectionHeading } from './SectionHeading';

const STACK = [
  { area: 'Frontend', items: ['React', 'TypeScript', 'Tailwind CSS'] },
  { area: 'Backend', items: ['Python · Django, FastAPI', 'PHP · Laravel', 'REST APIs'] },
  { area: 'Data', items: ['PostgreSQL', 'MySQL', 'MongoDB', 'Machine learning'] },
  { area: 'Also', items: ['Android apps', 'Docker'] },
];

export function About() {
  return (
    <section id="about" className="scroll-mt-20 px-5 py-28 sm:px-8 sm:py-36">
      <div className="mx-auto max-w-6xl">
        <SectionHeading index="03" kicker="About" title="Hello, I’m Avishek" />

        <figure className="relative mb-16 overflow-hidden rounded-3xl border border-white/[0.07]">
          <img
            src="/assets/profile.jpg"
            alt="Avishek Shrestha in a grey blazer and cap, under a studio spotlight"
            className="h-64 w-full object-cover object-[72%_30%] sm:h-80 lg:h-[26rem]"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-ink via-ink/40 to-transparent" />
          <figcaption className="absolute bottom-6 left-6 max-w-sm font-display text-2xl italic leading-snug text-paper sm:bottom-10 sm:left-10 sm:text-4xl">
            Interface, API, data — the whole stack.
          </figcaption>
        </figure>

        <div className="grid gap-14 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <div className="space-y-5 text-lg leading-relaxed text-paper/75">
            <p>
              I’m a full-stack developer from Kathmandu with a background in
              computer engineering. I like taking a problem all the way through:
              the interface people touch, the API behind it, and the data underneath —
              whether that ends up on the web, on Android, or in a model.
            </p>
            <p>
              Outside of work I play games, read tech blogs, and build things for fun.
              The last version of this site was an entire Windows desktop in the browser,
              complete with a terminal and an arcade. This one is quieter. Mostly.
            </p>
          </div>

          <dl className="grid grid-cols-2 gap-x-8 gap-y-8 self-start">
            {STACK.map(group => (
              <div key={group.area}>
                <dt className="mb-3 font-mono text-[11px] uppercase tracking-[0.2em] text-star">{group.area}</dt>
                {group.items.map(item => (
                  <dd key={item} className="py-0.5 text-[15px] text-paper/80">{item}</dd>
                ))}
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
