import { type ReactElement, useContext } from "react";
import type { Mention } from "../Prism/index.js";
import { PrismContext } from "../Prism/index.js";
import type { ProseProps } from "./types.js";
import "./styles.css";

const componentCssClassName = "prism-prose";

/**
 * No mention yet: the contract cannot say which things a text mentions, so
 * the site's text component receives none until it can.
 */
const NO_MENTIONS: readonly Mention[] = [];

/**
 * Text from the graph, such as a description. The site's `Text` component,
 * passed to `Prism`, draws it; the engine reads no markup of its own.
 * Without one, the text is drawn as plain paragraphs, parted on blank lines,
 * each trimmed and otherwise as written: no markup is interpreted and no
 * link is followed.
 */
export default function Prose({
  children,
  className,
  ...props
}: ProseProps): ReactElement {
  const { Text } = useContext(PrismContext);

  return (
    <div
      className={[componentCssClassName, className].filter(Boolean).join(" ")}
      {...props}
    >
      {Text ? (
        <Text mentions={NO_MENTIONS} text={children} />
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
