import type { ReactElement, ReactNode } from "react";
import { Chip } from "../../lib/Chip/index.js";
import type { TextProps } from "../../lib/Prism/index.js";
import { findMention } from "../../lib/Prose/index.js";

/** `[words](target)`, and nothing else of Markdown. */
const LINK = /\[([^\]]+)\]\(([^)\s]+)\)/g;

/**
 * A site's text component, as small as a test needs: one paragraph, where a
 * link to a mentioned thing is that thing's chip and any other link keeps
 * its words. A real site passes its Markdown renderer instead.
 */
export default function LinkedText({
  text,
  mentions,
}: TextProps): ReactElement {
  const parts: ReactNode[] = [];
  let last = 0;

  for (const match of text.matchAll(LINK)) {
    const [whole, words, target] = match as unknown as [string, string, string];
    const mention = findMention(mentions, target);

    parts.push(text.slice(last, match.index));
    parts.push(
      mention ? <Chip key={match.index} node={mention.node} /> : words,
    );
    last = match.index + whole.length;
  }
  parts.push(text.slice(last));

  return <p>{parts}</p>;
}
