import { defineConfig } from "vitest/config";

/** Lit and what stands on it: one copy for each project, in its own build. */
const LIT = [
  /^lit($|\/)/,
  /^lit-html/,
  /^lit-element/,
  /^@lit\//,
  /^@lit-labs\//,
];

/** Lit's build for a browser, which is not what Node resolves by itself. */
const BROWSER = { conditions: ["browser", "development"] };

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
        // A page: Lit's build for a browser, in a DOM.
        resolve: BROWSER,
        ssr: { resolve: BROWSER },
        test: {
          name: "page",
          environment: "jsdom",
          include: ["src/**/*.test.ts", "testing/**/*.test.ts"],
          exclude: ["src/**/*.ssr.test.ts", "src/**/*.stories.test.ts"],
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
      {
        // The story modules, which the tests here load and do not draw. Each
        // file has a DOM and modules of its own: the stories' would otherwise
        // stand in for those another file mocks, or loads before Lit.
        resolve: BROWSER,
        ssr: { resolve: BROWSER },
        test: {
          name: "stories",
          environment: "jsdom",
          include: ["src/**/*.stories.test.ts"],
          server: { deps: { inline: LIT } },
        },
      },
    ],
  },
});
