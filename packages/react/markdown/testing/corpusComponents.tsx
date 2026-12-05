import type { ReactElement } from "react";
import type { MarkdownComponents, MarkdownTagProps } from "../src/index.js";

/** Read an attribute as a string, or leave it out. */
function text(value: unknown): string | undefined {
  return value === undefined ? undefined : String(value);
}

/** `Callout` as the corpus describes it. */
function Callout({ title, open, children }: MarkdownTagProps): ReactElement {
  return (
    <aside className="callout" data-title={text(title)} data-open={text(open)}>
      {children}
    </aside>
  );
}

/** `Icon` as the corpus describes it. */
function Icon({
  name,
  size,
  iconSet,
  children,
}: MarkdownTagProps): ReactElement {
  return (
    <i
      className="icon"
      data-name={text(name)}
      data-size={text(size)}
      data-set={text(iconSet)}
    >
      {children}
    </i>
  );
}

/** `Tabs` as the corpus describes it. */
function Tabs({ children }: MarkdownTagProps): ReactElement {
  return <div className="tabs">{children}</div>;
}

/** `Tab` as the corpus describes it. */
function Tab({ label, children }: MarkdownTagProps): ReactElement {
  return (
    <section className="tab" data-label={text(label)}>
      {children}
    </section>
  );
}

/** `Link` as the corpus describes it. */
function Link({ href, children }: MarkdownTagProps): ReactElement {
  return (
    <a className="link" href={text(href)}>
      {children}
    </a>
  );
}

/** `Badge` as the corpus describes it. */
function Badge({ count }: MarkdownTagProps): ReactElement {
  return <span className="badge" data-count={text(count)} />;
}

/**
 * The corpus components of `@canonical/markdown-core/testing`, in React, with
 * no element overrides.
 */
export const corpusComponents: MarkdownComponents = {
  Badge,
  Callout,
  Icon,
  Link,
  Tab,
  Tabs,
};
