import { execFile } from "node:child_process";
import * as files from "node:fs/promises";
import * as os from "node:os";
import * as paths from "node:path";
import { promisify } from "node:util";

/** One story or page, as Storybook's index lists it. */
export type StoryIndexEntry = {
  readonly type: "docs" | "story";
  readonly id: string;
  readonly title: string;
  readonly name: string;
  /** The file it is written in, from its package's folder. */
  readonly importPath: string;
  /** The export that writes it; none for a page. */
  readonly exportName?: string;
};

const run = promisify(execFile);

/**
 * Read every story and page of one package's Storybook, in the order its
 * sidebar shows them, as Storybook's own index gives them: nothing is built,
 * and no id, title or name is spelled here.
 *
 * @note Impure: it runs the package's own `storybook index`, and reads what
 * that writes.
 *
 * @param packageFolder - The package whose `.storybook` is read.
 * @returns The entries.
 * @throws When the package's Storybook cannot be indexed.
 */
export default async function readStoryIndex(
  packageFolder: string,
): Promise<readonly StoryIndexEntry[]> {
  const folder = await files.mkdtemp(paths.join(os.tmpdir(), "story-index-"));
  const output = paths.join(folder, "index.json");
  try {
    await run(
      paths.join(packageFolder, "node_modules", ".bin", "storybook"),
      ["index", "--output-file", output, "--disable-telemetry"],
      { cwd: packageFolder },
    );
    const index: {
      readonly entries: Readonly<Record<string, StoryIndexEntry>>;
    } = JSON.parse(await files.readFile(output, "utf8"));
    const entries = Object.values(index.entries);
    // The index may list a title's page apart from its stories: the sidebar
    // shows them together, where the first of them stands.
    const titles = new Set(entries.map(({ title }) => title));
    return [...titles].flatMap((shown) =>
      entries.filter(({ title }) => title === shown),
    );
  } finally {
    await files.rm(folder, { recursive: true, force: true });
  }
}
