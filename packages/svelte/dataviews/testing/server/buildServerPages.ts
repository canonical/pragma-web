import path from "node:path";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { build } from "vite";
import { SERVER_PAGES, SERVER_PAGES_FOLDER } from "./constants.js";

/**
 * Compile the test pages for a server, once before the tests run: the tests
 * themselves compile Svelte for a browser, and a page before scripts run is
 * what a server sends. The core stays outside the bundle, since a provider is
 * known by the registry of the core that made it.
 *
 * @note Impure: writes the compiled pages under the package's build cache.
 */
export default async function buildServerPages(): Promise<void> {
  await build({
    configFile: false,
    logLevel: "error",
    plugins: [svelte()],
    ssr: { noExternal: true },
    build: {
      ssr: true,
      outDir: path.resolve(SERVER_PAGES_FOLDER),
      minify: false,
      rolldownOptions: {
        input: Object.fromEntries(
          Object.entries(SERVER_PAGES).map(([name, source]) => [
            name,
            path.resolve(source),
          ]),
        ),
        external: /^@canonical\/dataviews-core(\/|$)/,
        output: { entryFileNames: "[name].js" },
      },
    },
  });
}
