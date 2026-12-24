import { execFileSync } from "node:child_process";
import * as files from "node:fs";
import * as os from "node:os";
import * as paths from "node:path";

/**
 * List the ids of every story and page in one package's Storybook, sorted, as
 * Storybook's own index gives them: nothing is built, and no id is spelled
 * here.
 *
 * @note Impure: it runs the package's own `storybook index`, and reads what
 * that writes.
 *
 * @param packageFolder - The package whose `.storybook` is read.
 * @returns The ids.
 * @throws When the package's Storybook cannot be indexed.
 */
export default function listStoryIds(packageFolder: string): readonly string[] {
  const folder = files.mkdtempSync(paths.join(os.tmpdir(), "story-index-"));
  const output = paths.join(folder, "index.json");
  try {
    execFileSync(
      paths.join(packageFolder, "node_modules", ".bin", "storybook"),
      ["index", "--output-file", output, "--disable-telemetry"],
      { cwd: packageFolder, stdio: "pipe" },
    );
    const index: { readonly entries: Readonly<Record<string, unknown>> } =
      JSON.parse(files.readFileSync(output, "utf8"));
    return Object.keys(index.entries).sort();
  } finally {
    files.rmSync(folder, { recursive: true, force: true });
  }
}
