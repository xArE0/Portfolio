interface SectionHeadingProps {
  index: string;
  title: string;
  kicker: string;
}

export function SectionHeading({ index, title, kicker }: SectionHeadingProps) {
  return (
    <div className="mb-12 flex flex-col gap-3 sm:mb-16">
      <p className="font-mono text-xs uppercase tracking-[0.25em] text-muted">
        <span className="text-star">{index}</span> — {kicker}
      </p>
      <h2 className="font-display text-5xl leading-none tracking-tight text-paper sm:text-7xl">{title}</h2>
    </div>
  );
}
