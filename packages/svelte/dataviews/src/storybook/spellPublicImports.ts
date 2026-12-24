/** The relative imports a shown file makes, and how an application spells them. */
const SPELLINGS: readonly (readonly [RegExp, string])[] = [
  // The core's own example files, such as its French record.
  [/"(?:\.\.\/)+src\/lib\/index\.js"/g, '"@canonical/dataviews-core"'],
  [/"(?:\.\.\/)+lib\/(?:\w+\/)*index\.js"/g, '"@canonical/dataviews-svelte"'],
];

/** The note that marks an example of the core as no export of it. */
const NOTE = / \*\n \* @experimental Pre-release: .*\n \* .*\.\n/g;

/**
 * Spell the source of a file a page shows as an application writes it. The
 * file imports the package by its folders, since the package's own name leads
 * to its build, a second copy whose root the stories' parts would not find.
 *
 * @param source - The file's text.
 * @returns The text, importing the packages by their names.
 */
export default function spellPublicImports(source: string): string {
  return SPELLINGS.reduce(
    (spelled, [pattern, name]) => spelled.replace(pattern, name),
    source,
  ).replace(NOTE, "");
}
