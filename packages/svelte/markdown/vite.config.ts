import { svelte } from "@sveltejs/vite-plugin-svelte";
import { playwright } from "@vitest/browser-playwright";
import { createServer, type ViteDevServer } from "vite";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [
    svelte(),
    {
      // Serves the server rendering of a test fixture, so a browser test can
      // hydrate real server markup: GET /__ssr/<Fixture> renders
      // src/testing/<Fixture>.fixtures.svelte. It renders with a Vite server
      // of its own, configured as an application's, because the browser test
      // server inlines CommonJS dependencies of the reader into its module
      // runner, where they cannot run.
      name: "ssr-fixtures",
      configureServer(server) {
        let renderer: Promise<ViteDevServer> | undefined;
        server.middlewares.use("/__ssr/", async (req, res, next) => {
          try {
            renderer ??= createServer({
              configFile: false,
              root: server.config.root,
              plugins: [svelte()],
              logLevel: "silent",
              appType: "custom",
              server: { middlewareMode: true, hmr: false, ws: false },
            });
            const fixtureServer = await renderer;
            const fixture = (req.url ?? "").replace(/^\//, "");
            const { default: Fixture } = await fixtureServer.ssrLoadModule(
              `/src/testing/${fixture}.fixtures.svelte`,
            );
            const { render } =
              await fixtureServer.ssrLoadModule("svelte/server");
            res.setHeader("content-type", "text/html");
            res.end(render(Fixture).body);
          } catch (error) {
            next(error);
          }
        });
        server.httpServer?.once("close", () => {
          renderer?.then((fixtureServer) => fixtureServer.close());
        });
      },
    },
  ],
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
          include: ["src/**/*.svelte.test.ts"],
          setupFiles: ["./vitest-setup-client.ts"],
        },
      },
      {
        extends: true,
        test: {
          name: "ssr",
          environment: "node",
          include: ["src/**/*.ssr.test.ts"],
        },
      },
      {
        // Hydrates server markup in jsdom, with components compiled for the
        // browser, so a hydration mismatch is caught without a browser.
        extends: true,
        resolve: { conditions: ["browser"] },
        test: {
          name: "dom",
          environment: "jsdom",
          include: ["src/**/*.dom.test.ts"],
          globalSetup: ["./src/testing/renderServerFixtures.ts"],
        },
      },
      {
        extends: true,
        test: {
          name: "server",
          environment: "node",
          include: ["src/**/*.test.ts"],
          exclude: [
            "src/**/*.svelte.test.ts",
            "src/**/*.ssr.test.ts",
            "src/**/*.dom.test.ts",
          ],
        },
      },
    ],
  },
});
