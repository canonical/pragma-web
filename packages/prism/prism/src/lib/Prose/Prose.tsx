import { normalizeUri } from "micromark-util-sanitize-uri";
import { type ReactElement, useMemo } from "react";
import Markdown, { type Components, defaultUrlTransform } from "react-markdown";
import { useFragment } from "react-relay";
import { Chip } from "../Chip/index.js";
import { prismProseFragment } from "../graphql/index.js";
import type { ProseProps } from "./types.js";
import "./styles.css";

const componentCssClassName = "prism-prose";

/**
 * Text from the graph: plain Markdown, where a link whose target names a
 * thing, such as `[Button](ds:Button)`, is drawn as that thing's chip, with
 * the thing's own label rather than the words of the link. Only links are
 * read this way; a bare `ds:Button` in a sentence stays text.
 *
 * A link to a thing the text was not given among its `mentions` is left as
 * its words, without a link, since a compact name is not an address. Raw
 * HTML in the text is not rendered.
 */
export default function Prose({
  children,
  mentions,
  className,
  ...props
}: ProseProps): ReactElement {
  const things = useFragment(prismProseFragment, mentions ?? null);
  // Markdown percent-encodes a link's target before anyone reads it, so
  // each name is kept as written and as Markdown will hand it over.
  const byName = useMemo(
    () =>
      new Map(
        (things ?? []).flatMap((thing) =>
          [thing.uri, thing._meta.curie].flatMap((name) => [
            [name, thing] as const,
            [normalizeUri(name), thing] as const,
          ]),
        ),
      ),
    [things],
  );
  const components = useMemo<Components>(
    () => ({
      a: ({ href, children: words }) => {
        const thing = href === undefined ? undefined : byName.get(href);

        if (thing) return <Chip node={thing} />;
        // An address Markdown judged unsafe, such as a compact name nothing
        // was given for, arrives empty.
        if (!href) return <>{words}</>;

        return <a href={href}>{words}</a>;
      },
    }),
    [byName],
  );

  return (
    <div
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
      {...props}
    >
      <Markdown
        components={components}
        urlTransform={(url) =>
          byName.has(url) ? url : defaultUrlTransform(url)
        }
      >
        {children}
      </Markdown>
    </div>
  );
}
