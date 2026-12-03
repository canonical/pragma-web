/**
 * Splits a field name into its path segments. Both react-hook-form's dotted
 * form and SvelteKit's bracket form are read: `contacts.0.email` and
 * `contacts[0].email` both give `["contacts", "0", "email"]`.
 * @note Pure.
 */
export default function splitPath(name: string): string[] {
  return name.split(/[.[\]]+/).filter((segment) => segment !== "");
}
