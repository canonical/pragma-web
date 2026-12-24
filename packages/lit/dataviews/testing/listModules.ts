import path from "node:path";

/** One built file of a consumer's bundle, as far as its modules are read. */
type Built = {
  readonly output: readonly {
    readonly type: string;
    readonly moduleIds?: readonly string[];
  }[];
};

/**
 * Bundle one consumer of the package's sources as an application would, the
 * core with it, and list the modules the bundle holds.
 *
 * @param source - The consumer's one module, which names files by their path.
 * @returns The ids of the modules in the bundle.
 * @note Impure: runs a build, and writes nothing.
 */
export default async function listModules(
  source: string,
): Promise<readonly string[]> {
  const { build } = await import("vite");
  const result = (await build({
    configFile: false,
    logLevel: "silent",
    // Resolved from the package root, where the suite runs.
    root: path.resolve("."),
    plugins: [
      {
        name: "consumer",
        resolveId: (id) => (id === "consumer" ? "\0consumer" : null),
        load: (id) => (id === "\0consumer" ? source : null),
      },
    ],
    build: {
      write: false,
      minify: false,
      rollupOptions: {
        input: "consumer",
        // An application build drops its entry's exports, and with them
        // everything but side effects: keep them, as a consumer's use would.
        preserveEntrySignatures: "strict",
        external: [/^lit($|\/)/, /^@lit\//, /^@lit-labs\//],
      },
    },
  })) as Built | readonly Built[];
  return (Array.isArray(result) ? result : [result as Built])
    .flatMap(({ output }) => output)
    .flatMap((file) => (file.type === "chunk" ? (file.moduleIds ?? []) : []));
}
