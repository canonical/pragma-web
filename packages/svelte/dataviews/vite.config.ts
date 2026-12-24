import { svelte } from "@sveltejs/vite-plugin-svelte";
import { defineConfig } from "vitest/config";

export default defineConfig({
  // Storybook compiles its own Svelte files, and each story, with it.
  plugins: [svelte()],
  // A test that mounts a component runs it as a browser does.
  resolve: process.env.VITEST ? { conditions: ["browser"] } : {},
  test: {
    include: ["src/**/*.test.ts"],
    // Each test that needs a document says so in its first line.
    environment: "node",
    globalSetup: [
      "testing/server/buildServerPages.ts",
      "testing/bundle/buildPackage.ts",
    ],
  },
});
