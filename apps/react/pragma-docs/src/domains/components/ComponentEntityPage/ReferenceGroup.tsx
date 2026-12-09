import type { ReactNode } from "react";

/**
 * A group heading in the left lane with its rows under it, in the reading
 * lane: the construction behind every group in the reference sections
 * (Guidelines, Anatomy, Variants). The `.reference-prose` section that holds
 * it decides the layout.
 */
export function ReferenceGroup({
  id,
  heading,
  children,
}: {
  readonly id: string;
  readonly heading: ReactNode;
  readonly children: ReactNode;
}) {
  return (
    <section className="reference-prose-row" aria-labelledby={id}>
      <h3 id={id}>{heading}</h3>
      <div className="reference-prose-content">{children}</div>
    </section>
  );
}

/** One row of a group: a label in the first track, its content beside it. */
export function ReferenceSubrow({
  id,
  heading,
  children,
}: {
  readonly id: string;
  readonly heading: ReactNode;
  readonly children: ReactNode;
}) {
  return (
    <section className="reference-prose-subrow" aria-labelledby={id}>
      <h4 id={id}>{heading}</h4>
      <div className="reference-reading">{children}</div>
    </section>
  );
}
