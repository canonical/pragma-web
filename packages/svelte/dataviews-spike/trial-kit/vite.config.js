import { fileURLToPath } from "node:url";
import adapter from "@sveltejs/adapter-node";
import { sveltekit } from "@sveltejs/kit/vite";
import { defineConfig } from "vite";

const stack = (path) =>
  fileURLToPath(new URL(`../.stack/dist/${path}`, import.meta.url));

export default defineConfig({
  plugins: [sveltekit({ adapter: adapter() })],
  resolve: {
    dedupe: ["svelte"],
    alias: [
      {
        find: /^@canonical\/dataviews-core\/bindings$/,
        replacement: stack("lib/bindings/index.js"),
      },
      {
        find: /^@canonical\/dataviews-core$/,
        replacement: stack("index.js"),
      },
    ],
  },
  server: { fs: { allow: [".."] } },
});
