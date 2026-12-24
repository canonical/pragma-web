/** The imports the shown files make, and how an application spells them. */
const SPELLINGS: readonly (readonly [RegExp, string])[] = [
  // The core's own files name its index, and the package's files theirs.
  [/"(?:\.\.\/)+src\/lib\/index\.js"/g, '"@canonical/dataviews-core"'],
  [/"(?:\.\.\/)+index\.js"/g, '"@canonical/dataviews-lit"'],
  // The example records stand for the application's own.
  [/"@canonical\/dataviews-core\/testing"/g, '"./machines.js"'],
];

/**
 * The note marking a file as a tutorial example, or a name as experimental,
 * with the blank line before it.
 */
const NOTE = / \*\n \* @experimental Pre-release: .*\n \* .*\.\n/g;

/**
 * Spell a file of this repository as an application would write it, for a
 * page that shows its source: the packages by their public names, the example
 * records as a file beside it, and no note that the file is an example.
 * Story-only.
 *
 * @param source - The file's text.
 * @returns The text a page shows.
 */
export default function spellPublicImports(source: string): string {
  return SPELLINGS.reduce(
    (spelled, [pattern, replacement]) => spelled.replace(pattern, replacement),
    source,
  ).replace(NOTE, "");
}
