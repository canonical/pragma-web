import { fileURLToPath } from "node:url";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { createServer } from "vite";
import type { TestProject } from "vitest/node";
import { hydrationCases } from "./hydrationCases.js";

declare module "vitest" {
  interface ProvidedContext {
    /** The server rendering of each hydration case, by name. */
    serverMarkup: Record<string, string>;
    /** What the server render of a case threw, by name, if anything. */
    serverErrors: Record<string, string>;
  }
}

/**
 * Renders every hydration case with the components compiled for the server,
 * as `svelte/server` renders them in an application, and provides the markup
 * to the tests, which hydrate it with the components compiled for the
 * browser.
 * @note Impure: starts and stops a Vite server.
 */
export default async function setup(project: TestProject): Promise<void> {
  const server = await createServer({
    configFile: false,
    root: fileURLToPath(new URL("../..", import.meta.url)),
    plugins: [svelte()],
    logLevel: "silent",
    appType: "custom",
    server: { middlewareMode: true, hmr: false, ws: false },
  });
  try {
    const { default: Fixture } = await server.ssrLoadModule(
      "/src/testing/Hydration.fixtures.svelte",
    );
    const { render } = await server.ssrLoadModule("svelte/server");
    const markup: Record<string, string> = {};
    const errors: Record<string, string> = {};
    for (const [name, props] of Object.entries(hydrationCases)) {
      try {
        markup[name] = render(Fixture, { props }).body as string;
      } catch (error) {
        errors[name] = String(error);
      }
    }
    project.provide("serverMarkup", markup);
    project.provide("serverErrors", errors);
  } finally {
    await server.close();
  }
}
