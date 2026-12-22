/**
 * The page a plain Node server renders, in real browsers: `*.nojs.e2e.ts`
 * with scripts off, `*.js.e2e.ts` with them. `bun run build:demo` first.
 */
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { defineConfig, devices } from "playwright/test";

const port = Number(process.env["PORT"] ?? 6122);
const browsers = {
  chromium: devices["Desktop Chrome"],
  firefox: devices["Desktop Firefox"],
  webkit: devices["Desktop Safari"],
};

export default defineConfig({
  testDir: import.meta.dirname,
  outputDir: join(tmpdir(), "svelte-dataviews-spike"),
  workers: 1,
  reporter: "list",
  use: { baseURL: `http://127.0.0.1:${port}` },
  projects: Object.entries(browsers).flatMap(([name, use]) => [
    { name, testMatch: "**/*.js.e2e.ts", use },
    {
      name: `${name}-nojs`,
      testMatch: "**/*.nojs.e2e.ts",
      use: { ...use, javaScriptEnabled: false },
    },
  ]),
  webServer: {
    command: "node src/demo/server.ts",
    cwd: resolve(import.meta.dirname, ".."),
    env: { PORT: String(port) },
    url: `http://127.0.0.1:${port}/`,
    reuseExistingServer: false,
  },
});
