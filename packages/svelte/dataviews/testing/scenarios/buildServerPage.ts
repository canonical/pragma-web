import path from "node:path";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { build } from "vite";
import { SERVER_PAGE_FILE, SERVER_PAGE_FOLDER } from "./constants.js";

/**
 * Compile the scenario page for a server, once before the tests run: the
 * tests themselves compile Svelte for a browser, and a page before scripts
 * run is what a server sends. The core stays outside the bundle, since a
 * provider is known by the registry of the core that made it.
 *
 * @note Impure: writes the compiled page under the package's build cache.
 */
export default async function buildServerPage(): Promise<void> {
  await build({
    configFile: false,
    logLevel: "error",
    plugins: [svelte()],
    ssr: { noExternal: true },
    build: {
      ssr: path.resolve("testing/scenarios/renderPage.ts"),
      outDir: path.resolve(SERVER_PAGE_FOLDER),
      minify: false,
      rolldownOptions: {
        external: /^@canonical\/dataviews-core(\/|$)/,
        output: { entryFileNames: SERVER_PAGE_FILE },
      },
    },
  });
}
