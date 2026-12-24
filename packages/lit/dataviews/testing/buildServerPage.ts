import path from "node:path";
import { build } from "vite";

/** Where the server's half of the test page is built, outside what ships. */
export const SERVER_PAGE = path.resolve(
  "node_modules/.cache/dataviews-lit/serverPage.cjs",
);

/**
 * Build the server's half of the test page as Node loads it: Lit's build for
 * a server, in one file, the core left out of it, since a provider is known
 * by the registry of the very core that made it.
 *
 * @note Impure: writes the file every test run reads.
 */
export default async function buildServerPage(): Promise<void> {
  await build({
    configFile: false,
    logLevel: "error",
    build: {
      ssr: "testing/serverPage.ts",
      outDir: path.dirname(SERVER_PAGE),
      emptyOutDir: true,
      rollupOptions: {
        // The pages register the renderer guide's elements by importing their
        // files, which the package's manifest says do nothing by themselves:
        // it names what the package ships. Every module is kept here.
        treeshake: false,
        output: { format: "cjs", entryFileNames: path.basename(SERVER_PAGE) },
      },
    },
    ssr: {
      noExternal: true,
      external: [
        "@canonical/dataviews-core",
        "@canonical/dataviews-core/bindings",
        "@canonical/dataviews-core/focus",
        "@canonical/dataviews-core/virtualization",
      ],
    },
  });
}
