import type { Mention } from "../Prism/index.js";

/**
 * A target with every percent-escape read, reserved characters such as `#`,
 * `/` and `?` included, or as it is when an escape is broken.
 */
function decode(target: string): string {
  try {
    return decodeURIComponent(target);
  } catch {
    return target;
  }
}

/**
 * The mentioned thing a link points at, by its IRI or its compact name,
 * written as is or percent-encoded, as a Markdown parser hands a link's
 * target over. A site's link component calls it to draw `<Chip>` for a
 * thing and an ordinary link for anything else.
 */
export default function findMention(
  mentions: readonly Mention[],
  href: string,
): Mention | undefined {
  const target = decode(href);

  return mentions.find(({ uri, curie }) =>
    [uri, curie].some((name) => name === href || decode(name) === target),
  );
}
