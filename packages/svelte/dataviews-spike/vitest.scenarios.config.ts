/** The shared scenarios over this trial's page, as the core has them. */
import { fileURLToPath } from "node:url";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { defineConfig } from "vitest/config";
import { contract, coreAliases } from "./heldCore.js";

export default defineConfig({
  plugins: [svelte()],
  resolve: {
    conditions: ["browser", "development", "module", "import"],
    alias: [
      ...coreAliases,
      {
        find: /^@canonical\/dataviews-core\/testing$/,
        replacement: `${contract}runtime/dataviews/testing/index.ts`,
      },
      {
        find: /^vitest$/,
        replacement: fileURLToPath(
          new URL("./node_modules/vitest/", import.meta.url),
        ),
      },
    ],
  },
  test: {
    include: ["test/scenarios/*.test.ts"],
    environment: "jsdom",
    globalSetup: ["test/scenarios/globalSetup.ts"],
    setupFiles: ["test/scenarios/setup.ts"],
  },
});
