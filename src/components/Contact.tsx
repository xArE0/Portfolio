import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Mail, MapPin } from 'lucide-react';
import { CONTACT } from '../lib/contact';
import { GithubIcon, LinkedinIcon } from './BrandIcons';
import { SectionHeading } from './SectionHeading';

export function Contact() {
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
    <section id="contact" className="scroll-mt-20 px-5 pb-16 pt-28 sm:px-8 sm:pt-36">
      <div className="mx-auto max-w-6xl">
        <SectionHeading index="04" kicker="Contact" title="Say hello" />
        <p className="-mt-6 mb-12 max-w-lg text-lg text-paper/70 sm:-mt-8">
          Open to roles, freelance work and hackathon teams. The inbox is checked daily —
          and, yes, sometimes nightly.
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <a
            href={`mailto:${CONTACT.email}`}
            className="inline-flex items-center gap-2.5 rounded-full bg-paper px-6 py-3 font-medium text-ink transition-transform hover:-translate-y-0.5"
          >
            <Mail className="h-4 w-4" />
            {CONTACT.email}
          </a>
          <button
            type="button"
            onClick={copy}
            className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-3 text-sm text-paper/80 transition-colors hover:border-white/30 hover:text-paper"
          >
            {copied ? <Check className="h-4 w-4 text-star" /> : <Copy className="h-4 w-4" />}
            <span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>

        <ul className="mt-10 flex flex-wrap gap-x-8 gap-y-3 text-paper/70">
          <li>
            <a href={CONTACT.github} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 hover:text-paper">
              <GithubIcon className="h-4 w-4" /> GitHub
            </a>
          </li>
          <li>
            <a href={CONTACT.linkedin} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 hover:text-paper">
              <LinkedinIcon className="h-4 w-4" /> LinkedIn
            </a>
          </li>
          <li className="inline-flex items-center gap-2">
            <MapPin className="h-4 w-4" /> {CONTACT.location}
          </li>
        </ul>
      </div>
    </section>
  );
}
