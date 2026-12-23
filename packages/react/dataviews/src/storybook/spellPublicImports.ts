/**
 * A tutorial file's source as an application would write it: a package's own
 * relative imports spelled as the public `@canonical/dataviews-react` and
 * `@canonical/dataviews-core` entries, a sibling part's import spelled as a sibling file, and the note
 * that keeps the example out of the package dropped. Story-only.
 */

/** The relative imports the tutorial's files make, and how an application spells them. */
const SPELLINGS: readonly (readonly [RegExp, string])[] = [
  [
    /"(?:\.\.\/)+lib\/(?:\w+\/)*(?:hooks|DataViews)\/index\.js"/g,
    '"@canonical/dataviews-react"',
  ],
  [/"(?:\.\.\/)+src\/lib\/index\.js"/g, '"@canonical/dataviews-core"'],
  [/"\.\.\/\.\.\/hooks\/index\.js"/g, '"./useIsScripted.js"'],
  [/"\.\.\/(\w+)\/index\.js"/g, '"./$1.js"'],
];

/**
 * The note marking a file as a tutorial example, or a name as experimental,
 * with the blank line before it.
 */
const NOTE = / \*\n \* @experimental Pre-release: .*\n \* .*\.\n/g;

/** Spell one tutorial file's source as an application's own file. */
export default function spellPublicImports(source: string): string {
  return SPELLINGS.reduce(
    (spelled, [pattern, replacement]) => spelled.replace(pattern, replacement),
    source,
  ).replace(NOTE, "");
}
