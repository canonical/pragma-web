import { svelte } from "@sveltejs/vite-plugin-svelte";
import { build } from "vite";

/** Build the page's server half as Node loads it: Svelte without a DOM. */
export default async function globalSetup(): Promise<void> {
  await build({
    configFile: false,
    logLevel: "error",
    plugins: [svelte()],
    ssr: { noExternal: true },
    build: {
      ssr: "test/scenarios/renderPage.ts",
      outDir: ".scenarios",
      minify: false,
      rolldownOptions: {
        // A provider is known by its core's own registry: the page's core.
        external: /^@canonical\/dataviews-core/,
        output: { entryFileNames: "server.js" },
      },
    },
  });
}
