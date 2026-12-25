/** What stands before the code of every block: who draws it, and who may. */
const PRIVATE = `// Private: ds-data-views-query-bar draws this block, and no entry of the
// package exports it.`;

/**
 * Show one of the query bar's private blocks as the bar writes it, in place
 * of its story's own source, which holds the story's host and its test steps.
 * Story-only.
 *
 * @param code - The block's template.
 * @returns The story's `parameters`, which set its "Show code" text.
 */
export default function showBlockCode(code: string): {
  readonly docs: { readonly source: { readonly code: string } };
} {
  return { docs: { source: { code: `${PRIVATE}\n\n${code}` } } };
}
