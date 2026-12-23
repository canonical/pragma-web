import adapter from "@sveltejs/adapter-node";
import { sveltekit } from "@sveltejs/kit/vite";
import { defineConfig } from "vite";
import { coreAliases } from "../heldCore.ts";

export default defineConfig({
  plugins: [sveltekit({ adapter: adapter() })],
  resolve: {
    dedupe: ["svelte"],
    alias: coreAliases,
  },
  server: { fs: { allow: ["../../../../../.."] } },
});
