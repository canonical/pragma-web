import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
// Debt: reaches into the prototype for its CSS plugin instead of a shared one.
import { litCss } from "../ds-prototype/vite-plugin-lit-css.js";

const at = (path: string) => fileURLToPath(new URL(path, import.meta.url));

/** The core's own branch, read from its source: this trial never builds it. */
const core = at(
  "../../../../feat-dataviews-example-records/packages/runtime/dataviews/",
);

/**
 * `vite build` builds the client, `--mode early` the page that defines its
 * elements one by one, `--mode server` the server. The early page is built
 * alone, so that its split chunks leave the client's as they are.
 */
export default defineConfig(({ mode }) => ({
  plugins: [litCss({ include: (id) => id.startsWith(at("./src/")) })],
  // The lockfile holds @lit-labs/ssr-dom-shim twice: 1.6.0 under ssr, 1.5.1
  // under reactive-element. ssr 4.1.0 calls what only 1.6.0's elements have,
  // so with both, rendering any element inside another's root throws, and so
  // does context. One copy, and Lit bundled so that it uses it.
  resolve: {
    dedupe: ["@lit-labs/ssr-dom-shim"],
    alias: [
      {
        find: /^@canonical\/dataviews-core$/,
        replacement: `${core}src/index.ts`,
      },
      {
        find: /^@canonical\/dataviews-core\/(\w+)$/,
        replacement: `${core}src/lib/$1/index.ts`,
      },
    ],
  },
  ssr: { noExternal: true },
  build:
    mode === "server"
      ? {
          ssr: at("./src/server/main.ts"),
          outDir: "dist/server",
          target: "node24",
          minify: false,
        }
      : {
          outDir: "dist/client",
          emptyOutDir: mode !== "early",
          target: "es2022",
          rollupOptions: {
            input:
              mode === "early"
                ? { early: at("./src/lab/early.ts") }
                : {
                    client: at("./src/app/client.ts"),
                    lab: at("./src/lab/client.ts"),
                  },
            output: {
              entryFileNames: "[name].js",
              chunkFileNames:
                mode === "early" ? "early-[name].js" : "[name].js",
            },
          },
        },
  test: {
    server: { deps: { inline: [/lit/] } },
    projects: [
      {
        extends: true,
        test: {
          name: "server",
          include: ["test/*.test.ts"],
          environment: "node",
        },
      },
      {
        extends: true,
        resolve: {
          conditions: ["browser", "development", "module", "import"],
          alias: [
            {
              find: /^@canonical\/dataviews-core\/testing$/,
              replacement: `${core}testing/index.ts`,
            },
            { find: /^vitest$/, replacement: at("./node_modules/vitest/") },
          ],
        },
        test: {
          name: "scenarios",
          include: ["test/scenarios/*.test.ts"],
          environment: "jsdom",
          globalSetup: ["test/scenarios/globalSetup.ts"],
          setupFiles: ["test/scenarios/setup.ts"],
        },
      },
    ],
  },
}));
