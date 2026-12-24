import path from "node:path";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { build } from "vite";
import type { Bundled } from "./types.js";

/** One file of a build's output, as far as it is read here. */
type OutputFile = {
  readonly type: string;
  readonly moduleIds?: readonly string[];
  readonly imports?: readonly string[];
};

/**
 * Bundle a module as an application's build would, and list what it holds.
 * The package is found by its name, through its `exports`, so what is read is
 * the built package. Svelte, SvelteKit and the other packages stay outside.
 *
 * @param source - The module's source.
 * @returns The modules bundled and the modules left outside.
 */
export default async function bundleConsumer(source: string): Promise<Bundled> {
  const result = await build({
    configFile: false,
    logLevel: "silent",
    root: path.resolve("."),
    plugins: [
      svelte(),
      {
        name: "consumer",
        resolveId: (id) => (id === "consumer" ? "\0consumer" : null),
        load: (id) => (id === "\0consumer" ? source : null),
      },
    ],
    build: {
      write: false,
      minify: false,
      rolldownOptions: {
        input: "consumer",
        // An application build drops its entry's exports, and with them
        // everything but side effects: keep them, as a consumer's use would.
        preserveEntrySignatures: "strict",
        external: (id) =>
          /^(svelte|\$app|@sveltejs\/kit)(\/|$)/.test(id) ||
          /^@canonical\/(?!dataviews-svelte|dataviews-core)/.test(id),
      },
    },
  });
  const files = (Array.isArray(result) ? result : [result]).flatMap(
    (output): readonly OutputFile[] =>
      "output" in output ? output.output : [],
  );
  const root = `${path.resolve(".")}${path.sep}`;
  return {
    modules: files
      .flatMap((file) => file.moduleIds ?? [])
      .map((id) => id.replace(root, "")),
    outside: files.flatMap((file) => file.imports ?? []),
  };
}
