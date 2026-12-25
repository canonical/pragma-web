/**
 * Take the inputs of some props away from the Controls panel and the props
 * table, whose rows stay: for a prop a story supplies itself, or one its
 * drawing does not follow. Pure.
 *
 * @param names - The props, as the part's table lists them.
 * @returns The `argTypes` of a meta or of a story.
 */
export default function dropControls(
  ...names: readonly string[]
): Readonly<Record<string, { readonly control: false }>> {
  return Object.fromEntries(names.map((name) => [name, { control: false }]));
}
