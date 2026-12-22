/**
 * The trial of the API over the core pragma-web#1800 leaves, built by
 * scripts/buildStackCore.sh.
 */
import { fileURLToPath } from "node:url";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

const stack = (path: string): string =>
  fileURLToPath(new URL(`./.stack/dist/${path}`, import.meta.url));

const resolve = {
  alias: [
    {
      find: /^@canonical\/dataviews-core\/bindings$/,
      replacement: stack("lib/bindings/index.js"),
    },
    {
      find: /^@canonical\/dataviews-core$/,
      replacement: stack("index.js"),
    },
  ],
};

export default defineConfig({
  plugins: [svelte()],
  resolve,
  test: {
    projects: [{ extends: true, resolve: { conditions: ["browser"] }, test: { name: "dom", environment: "jsdom", include: ["src/trial/**/*.svelte.test.ts"] } },
      {
        extends: true,
        test: {
          name: "trial",
          include: ["src/trial/**/*.svelte.test.ts"],
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [{ browser: "chromium" }],
          },
        },
      },
      {
        extends: true,
        test: {
          name: "trial-ssr",
          environment: "node",
          include: ["src/trial/**/*.ssr.test.ts"],
        },
      },
      {
        // `hydratable` runs only under Svelte's experimental flag.
        extends: false,
        plugins: [
          svelte({ compilerOptions: { experimental: { async: true } } }),
        ],
        resolve,
        test: {
          name: "trial-async",
          environment: "node",
          include: ["src/trial/**/*.async.test.ts"],
        },
      },
    ],
  },
});
