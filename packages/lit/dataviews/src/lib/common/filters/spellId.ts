/**
 * Spell the id of an element of a form from a control's id: percent-encoded,
 * since an id reference holds no whitespace, under the form's own prefix.
 *
 * @param prefix - What the ids of one form start with.
 * @param parts - The control's id, and what the element is of it.
 * @returns The id.
 */
export default function spellId(
  prefix: string,
  ...parts: readonly string[]
): string {
  return [prefix, ...parts.map(encodeURIComponent)].join("-");
}
