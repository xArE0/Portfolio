import { useEffect, useRef, useState } from 'react';
import { CONTACT } from '../lib/contact';
import { GithubIcon, LinkedinIcon } from './BrandIcons';

export function SayHello() {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT.email);
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      window.location.href = `mailto:${CONTACT.email}`;
    }
  };

  return (
    <>
      <div className="hello">
        <a href={`mailto:${CONTACT.email}`} className="hello-mail">{CONTACT.email}</a>
        <button type="button" onClick={copy}>
          <span aria-live="polite">{copied ? '[ copied ]' : '[ copy ]'}</span>
        </button>
      </div>
      <ul className="hello-links">
        <li><a href={CONTACT.github} target="_blank" rel="noreferrer"><GithubIcon className="h-4 w-4" /> GitHub</a></li>
        <li><a href={CONTACT.linkedin} target="_blank" rel="noreferrer"><LinkedinIcon className="h-4 w-4" /> LinkedIn</a></li>
        <li>{CONTACT.location}</li>
      </ul>
    </>
  );
}
