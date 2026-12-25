/**
 * Leave inputs of an element out of its docs table, such as an attribute
 * whose property the table lists already. Story-only.
 *
 * @param names - The inputs, as the docs data names them.
 * @returns Their `argTypes`.
 */
export default function withoutRows(
  ...names: readonly string[]
): Readonly<Record<string, { readonly table: { readonly disable: true } }>> {
  return Object.fromEntries(
    names.map((name) => [name, { table: { disable: true } }]),
  );
}
