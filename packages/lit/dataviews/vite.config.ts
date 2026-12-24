import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

/** One entry of the manifest: an entry without `import` has no module yet. */
type Entry = { readonly types: string; readonly import?: string };

const manifest: { readonly exports: Readonly<Record<string, Entry>> } =
  JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));

// The manifest is the one list of entries: an entry is built once it names
// the module it loads, and that module's place says where its source is.
const entry = Object.values(manifest.exports).flatMap(({ import: module }) =>
  module === undefined
    ? []
    : [module.replace("./dist/esm/", "src/").replace(/\.js$/, ".ts")],
);

const sources = fileURLToPath(new URL("./src/", import.meta.url));

/** A file name for a shared sheet, from its package and its place there. */
const spellSheet = (id: string): string =>
  (id.split("?")[0] ?? id)
    .replace(/^.*\/(?:packages\/styles|@canonical)\//, "")
    .replace(/\.css$/, "")
    .replaceAll(/[^\w]+/g, "-");

export default defineConfig({
  plugins: [
    {
      // The bundler heads a module with the id it was read by. A sheet's id
      // is a path on the machine that built it, with the query that made it
      // text: neither belongs in what ships.
      name: "dataviews-lit:sheet-ids",
      renderChunk: (code) => code.replace(/^\/\/ .*\.css\?inline\n/, ""),
    },
  ],
  build: {
    // Keep `light-dark()` and nesting as written in the sheets a root adopts.
    cssTarget: "esnext",
    lib: { entry, formats: ["es"] },
    rollupOptions: {
      // Lit has one build for a server and one for a browser, and a provider
      // is known by its core's own registry: the application's copy of each.
      external: [
        /^lit($|\/)/,
        /^@lit\//,
        /^@lit-labs\//,
        /^@canonical\/dataviews-core($|\/)/,
      ],
      output: {
        // One file for each module, as the sources lie: an element's entry
        // is then the one file that registers it, which `sideEffects` names.
        preserveModules: true,
        preserveModulesRoot: "src",
        dir: "dist/esm",
        // A shared sheet lies outside the sources, in a package of its own
        // or under `node_modules`, which no package ships: each is placed
        // beside the module that compiles it, under its own path's name.
        entryFileNames: ({ name, facadeModuleId: id }) => {
          if (id?.includes(".css") !== true) {
            return `${name}.js`;
          }
          return id.startsWith(sources)
            ? `${id.slice(sources.length).replace(/\.css.*$/, "")}.js`
            : `lib/common/styles/sheets/${spellSheet(id)}.js`;
        },
      },
    },
  },
});
