import type { ReactNode } from "react";

interface SectionHeadProps {
  /** The heading's id, which the section is named by. */
  id: string;
  title: string;
  /** A line or two under the heading. */
  lede?: ReactNode;
  /** What sits at the heading's right: a count, a tally. */
  aside?: ReactNode;
}

/** A section's heading, the same on every page (dev plans/contracts/layout-polish.md). */
export function SectionHead({ id, title, lede, aside }: SectionHeadProps) {
  return (
    <header className="section__head">
      <h2 id={id} className="section__title">
        {title}
      </h2>
      {aside}
      {lede && <p className="section__lede">{lede}</p>}
    </header>
  );
}

interface SectionProps extends SectionHeadProps {
  /** Heading on the left and the rest on the right, where there is room: for pages of prose. */
  split?: boolean;
  children?: ReactNode;
}

/** One part of a page. The page draws the rule and the space above it (section.css). */
export function Section({ split = false, children, ...head }: SectionProps) {
  return (
    <section className={split ? "section section--split" : "section"} aria-labelledby={head.id}>
      <SectionHead {...head} />
      {children}
    </section>
  );
}
