import { svelte } from "@sveltejs/vite-plugin-svelte";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";
import { coreAliases } from "./heldCore.js";

export default defineConfig({
  plugins: [svelte()],
  resolve: { alias: coreAliases },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: "client",
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [
              { browser: "chromium" },
              { browser: "firefox" },
              { browser: "webkit" },
            ],
          },
          include: ["src/{lib,demo}/**/*.svelte.test.ts"],
        },
      },
      {
        extends: true,
        test: {
          name: "ssr",
          environment: "node",
          include: ["src/{lib,demo}/**/*.ssr.test.ts"],
          // svelte-ds-global imports svelte-icons, whose .svelte files Node
          // cannot load.
          server: { deps: { inline: [/@canonical/] } },
        },
      },
      {
        extends: true,
        test: {
          name: "server",
          environment: "node",
          include: ["src/{lib,demo}/**/*.test.ts"],
          exclude: ["src/**/*.svelte.test.ts", "src/**/*.ssr.test.ts"],
        },
      },
    ],
  },
});
