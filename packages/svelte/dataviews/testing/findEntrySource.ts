/**
 * Find the source barrel that one entry of `package.json` is built from. An
 * entry names its built declarations, which exist only after a build; the
 * names it offers are those of the barrel under `src/lib`.
 *
 * @param types - The entry's `types` path, such as `./dist/kit/index.d.ts`.
 * @returns The barrel's path from the package root.
 */
export default function findEntrySource(types: string): string {
  return types.replace(/^\.\/dist\//, "src/lib/").replace(/\.d\.ts$/, ".ts");
}
