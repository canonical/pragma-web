/**
 * The SvelteKit application's pass: Chromium alone, one worker, against the
 * application as built and served by Node on its own port. The `js-off`
 * project runs the `*.nojs.journey.ts` journeys with scripting disabled.
 *
 * `bun run build && bun run build:kit && bun run test:kit`. A Chromium other
 * than Playwright's own is used when `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`
 * names one; `DATAVIEWS_KIT_PORT` moves the port.
 */

import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { defineConfig, devices } from "playwright/test";

const port = Number(process.env.DATAVIEWS_KIT_PORT ?? 6015);
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;

export default defineConfig({
  testDir: resolve(import.meta.dirname, "journeys"),
  outputDir: join(tmpdir(), "dataviews-svelte-kit"),
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: "list",
  use: {
    ...devices["Desktop Chrome"],
    baseURL: `http://127.0.0.1:${port}`,
    launchOptions: executablePath === undefined ? {} : { executablePath },
  },
  projects: [
    {
      name: "chromium",
      testMatch: "**/*.journey.ts",
      testIgnore: "**/*.nojs.journey.ts",
    },
    {
      name: "js-off",
      testMatch: "**/*.nojs.journey.ts",
      use: { javaScriptEnabled: false },
    },
  ],
  webServer: {
    command: "node .build-cache/kit/index.js",
    cwd: resolve(import.meta.dirname, "../.."),
    env: { HOST: "127.0.0.1", PORT: String(port) },
    url: `http://127.0.0.1:${port}/`,
    reuseExistingServer: false,
  },
});
