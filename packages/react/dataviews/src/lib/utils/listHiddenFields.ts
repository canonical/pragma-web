/** One hidden control of a GET form: a parameter carried as it was spelled. */
type HiddenField = {
  /** Distinct among the fields, so a repeated parameter keys its own control. */
  readonly key: string;
  readonly name: string;
  readonly value: string;
};

/** The base a relative href is read against; only its parameters are kept. */
const HREF_BASE = "http://localhost";

/**
 * The hidden controls a GET form carries beside its own: every parameter of
 * the destination's href, duplicates included and in order, less the names
 * the form's visible controls submit themselves. Nothing without an href —
 * an adapter that spells none has no destination for a form to reach.
 */
export default function listHiddenFields(
  href: string | null,
  omit: readonly string[],
): readonly HiddenField[] {
  if (href === null) {
    return [];
  }
  const seen = new Map<string, number>();
  return [...new URL(href, HREF_BASE).searchParams]
    .filter(([name]) => !omit.includes(name))
    .map(([name, value]) => {
      const pair = `${name}=${value}`;
      const repeat = seen.get(pair) ?? 0;
      seen.set(pair, repeat + 1);
      return { key: repeat === 0 ? pair : `${pair}#${repeat}`, name, value };
    });
}
