/**
 * The SvelteKit application that tries the `./kit` entry: one route whose
 * `load` answers the rows. It runs the package as built, so `bun run build`
 * comes first.
 *
 * The application imports the package by its name. No folder links the
 * package into its own `node_modules`, so each entry of the package's
 * `exports` is resolved here, to the built file an application's bundler
 * would be handed.
 */

import { readFileSync } from "node:fs";
import path from "node:path";
import adapter from "@sveltejs/adapter-node";
import { sveltekit } from "@sveltejs/kit/vite";
import { defineConfig } from "vite";

const packageRoot = path.resolve(import.meta.dirname, "../..");
const manifest: {
  readonly name: string;
  readonly exports: Readonly<Record<string, { readonly svelte: string }>>;
} = JSON.parse(readFileSync(path.join(packageRoot, "package.json"), "utf8"));

export default defineConfig({
  root: import.meta.dirname,
  plugins: [
    // Built beside the package's other throwaway output, which no commit
    // holds.
    sveltekit({ adapter: adapter({ out: "../../.build-cache/kit" }) }),
  ],
  resolve: {
    // The longest name first, so the root's does not take an entry's.
    alias: Object.entries(manifest.exports)
      .map(([entry, { svelte }]) => ({
        find: path.posix.join(manifest.name, entry),
        replacement: path.join(packageRoot, svelte),
      }))
      .sort((one, other) => other.find.length - one.find.length)
      .map(({ find, replacement }) => ({
        find: new RegExp(`^${find}$`),
        replacement,
      })),
  },
  server: { fs: { allow: [packageRoot] } },
});
