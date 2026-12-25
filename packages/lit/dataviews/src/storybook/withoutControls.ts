/**
 * Show inputs of an element in its docs table with no control: slots and
 * parts, which no control can fill, and properties the stories supply
 * themselves. Story-only.
 *
 * @param names - The inputs, as the docs data names them: a property or an
 * attribute by its name, a slot as `actions-slot`, a part as `table-part`.
 * @returns Their `argTypes`.
 */
export default function withoutControls(
  ...names: readonly string[]
): Readonly<Record<string, { readonly control: false }>> {
  return Object.fromEntries(names.map((name) => [name, { control: false }]));
}
