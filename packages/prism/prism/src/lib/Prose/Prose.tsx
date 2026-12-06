import { type ReactElement, useContext, useMemo } from "react";
import { useFragment } from "react-relay";
import { prismProseFragment } from "../graphql/index.js";
import { PrismContext } from "../Prism/index.js";
import type { ProseProps } from "./types.js";
import "./styles.css";

const componentCssClassName = "prism-prose";

/**
 * Text from the graph, such as a description. The site's `Text` component,
 * passed to `Prism`, draws it with the things it mentions; the engine reads
 * no markup of its own. Without one, the text is drawn as plain paragraphs,
 * parted on blank lines, exactly as written: no markup is interpreted and
 * no link is followed.
 */
export default function Prose({
  children,
  mentions,
  className,
  ...props
}: ProseProps): ReactElement {
  const { Text } = useContext(PrismContext);
  const things = useFragment(prismProseFragment, mentions ?? null);
  const mentioned = useMemo(
    () =>
      (things ?? []).map((thing) => ({
        uri: thing.uri,
        curie: thing._meta.curie,
        node: thing,
      })),
    [things],
  );

  return (
    <div
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
      {...props}
    >
      {Text ? (
        <Text mentions={mentioned} text={children} />
      ) : (
        children
          .split(/\n\s*\n/)
          .map((paragraph) => paragraph.trim())
          .filter(Boolean)
          // biome-ignore lint/suspicious/noArrayIndexKey: paragraphs have no identity beyond their place in the text
          .map((paragraph, index) => <p key={index}>{paragraph}</p>)
      )}
    </div>
  );
}
