import { execFile } from "node:child_process";
import { promisify } from "node:util";
import type { Plugin } from "vite";

/** The query that asks for a module's markup, drawn on a server. */
const QUERY = "?server";

/**
 * What a Node of its own runs: it loads the module named last with Lit's
 * build for a server, every package left to Node, the workspace's too, so
 * the core is loaded once, and writes what the module exports by default.
 */
const DRAW = `
import { createServer } from "vite";
const node = await createServer({
  configFile: false,
  appType: "custom",
  logLevel: "error",
  server: { middlewareMode: true, hmr: false, ws: false },
  optimizeDeps: { noDiscovery: true },
  ssr: { external: true },
});
const pages = await node.ssrLoadModule(process.argv.at(-1));
process.stdout.write(JSON.stringify(pages.default));
await node.close();
`;

const run = promisify(execFile);

/**
 * Let a story import what a server sends for a page: a module imported with
 * `?server` is run in a Node of its own, with no DOM and none of Storybook's
 * globals, and what it exports by default, the markup of each of its pages,
 * is handed to the story as text. A browser cannot draw it: Lit renders on a
 * server only.
 *
 * @returns The plugin, for Storybook's own build.
 */
export default function drawServerMarkup(): Plugin {
  return {
    name: "dataviews-lit:server-markup",
    enforce: "pre",
    async resolveId(source, importer) {
      if (!source.endsWith(QUERY)) {
        return null;
      }
      const resolved = await this.resolve(
        source.slice(0, -QUERY.length),
        importer,
      );
      return resolved === null ? null : `${resolved.id}${QUERY}`;
    },
    async load(id) {
      if (!id.endsWith(QUERY)) {
        return null;
      }
      const file = id.slice(0, -QUERY.length);
      this.addWatchFile(file);
      const { stdout } = await run(
        process.execPath,
        ["--input-type=module", "--eval", DRAW, file],
        { maxBuffer: 64 * 1024 * 1024 },
      );
      return `export default ${stdout};`;
    },
  };
}
