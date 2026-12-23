import type { HiddenField } from "./types.js";

/** The base a relative href is read against; only its parameters are kept. */
const HREF_BASE = "http://localhost";

/**
 * The hidden controls a GET form carries beside its own: every parameter of
 * the address it leads to, repeated ones included and in order, less those
 * its visible controls submit themselves. None without an address. Pure.
 *
 * @param href - The address, or null.
 * @param omit - The parameters the form's own controls submit.
 * @returns The hidden controls, each under a key of its own.
 *
 * @experimental Pre-release: the whole surface is still settling, and this
 * name may change or move before the first release.
 */
export default function listHiddenFields(
  href: string | null,
  omit: readonly string[],
): readonly HiddenField[] {
  if (href === null) return [];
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
