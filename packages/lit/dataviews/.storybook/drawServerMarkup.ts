import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { build, type Plugin } from "vite";

/** The query that asks for a module's markup, drawn on a server. */
const DRAWN = "?server";

/** The query that asks for the module itself, to draw with in a Worker. */
const DRAWING = "?draw";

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

/** Draw every page a module exports, in a Node of its own. */
const drawPages = async (file: string): Promise<string> => {
  const { stdout } = await run(
    process.execPath,
    ["--input-type=module", "--eval", DRAW, file],
    { maxBuffer: 64 * 1024 * 1024 },
  );
  return stdout;
};

/** The id of the Worker's own module, which stands in no file. */
const WORKER = "\0dataviews-lit:draw-in-worker";

/**
 * Bundle a module for a Worker, which has no DOM either: with Lit's build
 * for a server, as Node resolves it, and every package in the one text. The
 * Worker answers each message, a page's name and what is asked of it as
 * JSON, with the markup the module's `draw` returns.
 */
const bundleForWorker = async (file: string): Promise<string> => {
  const bundled = await build({
    configFile: false,
    logLevel: "error",
    define: { "process.env.NODE_ENV": JSON.stringify("production") },
    plugins: [
      {
        name: "dataviews-lit:worker-entry",
        resolveId: (id) => (id === WORKER ? id : null),
        load: (id) =>
          id === WORKER
            ? `import { draw } from ${JSON.stringify(file)};
self.addEventListener("message", ({ data }) => {
  const { name, asked } = JSON.parse(data);
  self.postMessage(draw(name, asked));
});`
            : null,
      },
    ],
    build: {
      ssr: true,
      write: false,
      minify: true,
      // The sheets as Node writes them into the markup.
      cssMinify: false,
      rollupOptions: { input: WORKER, output: { codeSplitting: false } },
    },
    ssr: {
      noExternal: true,
      target: "webworker",
      resolve: { conditions: ["node", "module", "import", "default"] },
    },
  });
  if (Array.isArray(bundled) || !("output" in bundled)) {
    throw new Error(`${file} was not bundled as one text`);
  }
  return bundled.output[0].code;
};

/** What each query makes of the module it is asked of. */
const READERS: Readonly<Record<string, (file: string) => Promise<string>>> = {
  [DRAWN]: drawPages,
  [DRAWING]: async (file) => JSON.stringify(await bundleForWorker(file)),
};

/** The query an id ends in, of the two this plugin answers. */
const readQuery = (id: string): string | undefined =>
  Object.keys(READERS).find((query) => id.endsWith(query));

/**
 * Let a story show what a server sends for a page. Lit renders on a server
 * only, so a module is asked for in two ways:
 *
 * - with `?server`, it is run in a Node of its own, with no DOM and none of
 *   Storybook's globals, and what it exports by default, the markup of each
 *   of its pages, is handed to the story as text;
 * - with `?draw`, it is handed over as the text of a Worker, which draws one
 *   of its pages at an address nobody drew as Storybook was built. A story
 *   imports it only once a reader asks for such a page.
 *
 * @returns The plugin, for Storybook's own build.
 */
export default function drawServerMarkup(): Plugin {
  return {
    name: "dataviews-lit:server-markup",
    enforce: "pre",
    async resolveId(source, importer) {
      const query = readQuery(source);
      if (query === undefined) {
        return null;
      }
      const resolved = await this.resolve(
        source.slice(0, -query.length),
        importer,
      );
      return resolved === null ? null : `${resolved.id}${query}`;
    },
    async load(id) {
      const query = readQuery(id);
      const read = query === undefined ? undefined : READERS[query];
      if (query === undefined || read === undefined) {
        return null;
      }
      const file = id.slice(0, -query.length);
      this.addWatchFile(file);
      return `export default ${await read(file)};`;
    },
  };
}
