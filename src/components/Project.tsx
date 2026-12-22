import { ArrowUpRight } from 'lucide-react';
import { realUrl, type ProjectItem } from '../contentLoader';
import { GithubIcon } from './BrandIcons';

export function Project({ item }: { item: ProjectItem }) {
  const { meta } = item;
  const github = realUrl(meta.githubUrl);
  const live = realUrl(meta.liveUrl);
  const store = realUrl(meta.playStoreUrl);
  const name = meta.title ?? meta.name;
  const cover = item.mediaFiles.find(m => m.type === 'image');

  return (
    <article className="project">
      <h3>
        <span className="project-window" aria-hidden="true">[■]</span> {name}
        {meta.status && <span className="project-status">{meta.status}</span>}
      </h3>
      {cover && <img src={cover.path} alt="" loading="lazy" className="project-cover" />}
      <p>{meta.description}</p>
      {!!meta.technologies?.length && (
        <ul className="project-tools" aria-label="Built with">
          {meta.technologies.map(t => <li key={t}>{t}</li>)}
        </ul>
      )}
      {(live || store || github) && (
        <p className="project-links">
          {live && <a href={live} target="_blank" rel="noreferrer" aria-label={`Visit ${name}`}>Visit <ArrowUpRight className="h-3.5 w-3.5" /></a>}
          {store && <a href={store} target="_blank" rel="noreferrer" aria-label={`${name} on Google Play`}>Google Play <ArrowUpRight className="h-3.5 w-3.5" /></a>}
          {github && <a href={github} target="_blank" rel="noreferrer"><GithubIcon className="h-3.5 w-3.5" /> Source</a>}
        </p>
      )}
    </article>
  );
}
