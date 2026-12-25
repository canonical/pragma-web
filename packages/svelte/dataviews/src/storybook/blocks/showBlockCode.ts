/** What stands before the code of every block: who draws it, and who may. */
const PRIVATE = `<!-- Private: DataViewsQueryBar draws this block, and no entry of the package
exports it. A handler this does not declare, such as \`remove\`, is the bar's. -->`;

/**
 * Show one of the query bar's private blocks as the bar writes it, in place
 * of its story's own source, which holds the component that hosts it.
 *
 * @param code - The block's markup, with the script it reads where it has one.
 * @returns The story's `parameters`, with the sample.
 */
export default function showBlockCode(code: string): {
  readonly consumerCode: string;
} {
  return { consumerCode: `${PRIVATE}\n\n${code}` };
}
