import { svelte } from "@sveltejs/vite-plugin-svelte";
import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";
import compileStories from "./testing/stories/compileStories.js";

/**
 * Resolves SvelteKit's own modules, which stand only inside an application of
 * its, so that a test of an adapter can mock them.
 */
const resolveKitModules: Plugin = {
  name: "resolve-kit-modules",
  resolveId: (id) => (id.startsWith("$app/") ? `\0${id}` : undefined),
};

export default defineConfig({
  // Storybook compiles its own Svelte files, and each story, with it.
  plugins: [
    svelte(),
    process.env.VITEST ? [compileStories(), resolveKitModules] : [],
  ],
  // A test that mounts a component runs it as a browser does.
  resolve: process.env.VITEST ? { conditions: ["browser"] } : {},
  test: {
    include: ["src/**/*.test.ts", "testing/*.test.ts"],
    // Each test that needs a document says so in its first line.
    environment: "node",
    // Sweeping a whole page with axe, or hydrating every row of a long table,
    // can take a contended CI runner past Vitest's 5 seconds.
    testTimeout: 20_000,
    // Storybook's runtime holds Svelte components, which Node cannot import.
    server: { deps: { inline: [/@storybook\/svelte/] } },
    globalSetup: [
      "testing/server/buildServerPages.ts",
      "testing/bundle/buildPackage.ts",
    ],
  },
});
