/**
 * The keyboard-only pass: Chromium alone, one worker, against the built
 * Storybook served by Vite's static preview on its own port, never 6012,
 * which the package's own Storybook holds while it is written. The `js-off`
 * project runs the `*.nojs.keyboard.ts` journeys with scripting disabled.
 *
 * The journeys are the core's, shared by every binding whose stories carry
 * the same ids. The `frames` project is this package's: it checks the
 * accessibility of the pages the stories draw in a frame, that the
 * pagination hides no focused control in a short window, the letters and the
 * page keys in an open menu, and the reset of a form.
 *
 * `bun run build:storybook && bun run test:keyboard`. A Chromium other than
 * Playwright's own is used when `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` names
 * one; `DATAVIEWS_KEYBOARD_PORT` moves the port.
 */

import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { defineConfig, devices } from "playwright/test";

const port = Number(process.env.DATAVIEWS_KEYBOARD_PORT ?? 6015);
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;

export default defineConfig({
  testDir: resolve(
    import.meta.dirname,
    "../../../runtime/dataviews/testing/keyboard",
  ),
  outputDir: join(tmpdir(), "dataviews-lit-keyboard"),
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: "list",
  use: {
    ...devices["Desktop Chrome"],
    baseURL: `http://127.0.0.1:${port}`,
    launchOptions: executablePath === undefined ? {} : { executablePath },
    // A focus ring that fades in is not there yet when the walk reads it.
    contextOptions: { reducedMotion: "reduce" },
  },
  projects: [
    {
      name: "chromium",
      testMatch: "**/*.keyboard.ts",
      testIgnore: "**/*.nojs.keyboard.ts",
    },
    {
      name: "js-off",
      testMatch: "**/*.nojs.keyboard.ts",
      use: { javaScriptEnabled: false },
    },
    {
      // The package's own: the pages its stories draw in a frame, the
      // pagination in a short window, the keys of an open menu, and the reset
      // of a form.
      name: "frames",
      testDir: resolve(import.meta.dirname, "frames"),
      testMatch: "**/*.a11y.ts",
    },
  ],
  webServer: {
    command: `vite preview --outDir storybook-static --host 127.0.0.1 --port ${port} --strictPort`,
    cwd: resolve(import.meta.dirname, ".."),
    url: `http://127.0.0.1:${port}/index.json`,
    reuseExistingServer: false,
  },
});
