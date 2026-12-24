import { defineConfig } from "vitest/config";

/** Lit and what stands on it: one copy for each project, in its own build. */
const LIT = [
  /^lit($|\/)/,
  /^lit-html/,
  /^lit-element/,
  /^@lit\//,
  /^@lit-labs\//,
];

export default defineConfig({
  test: {
    // A contended runner takes the slow tests of whole pages past Vitest's
    // 5 seconds. React's package has the same limit, for the same reason.
    testTimeout: 20_000,
    projects: [
      {
        // A server: Lit's build for Node, and no DOM.
        test: {
          name: "server",
          environment: "node",
          include: ["src/**/*.ssr.test.ts"],
          // The sheets as they are: a server writes each into its markup.
          css: true,
        },
      },
      {
        // A page: Lit's build for a browser, which is not what Node resolves
        // by itself, in a DOM.
        resolve: { conditions: ["browser", "development"] },
        ssr: { resolve: { conditions: ["browser", "development"] } },
        test: {
          name: "page",
          environment: "jsdom",
          include: ["src/**/*.test.ts", "testing/**/*.test.ts"],
          exclude: ["src/**/*.ssr.test.ts"],
          server: { deps: { inline: LIT } },
          // Files share one DOM and one copy of each module: making them
          // again for every file took longer than the tests. A test must
          // therefore take back what it puts in the document.
          isolate: false,
          // The server's half of the test page is built once, for Node.
          globalSetup: ["./testing/buildServerPage.ts"],
          setupFiles: ["./testing/setupPage.ts"],
        },
      },
    ],
  },
});
