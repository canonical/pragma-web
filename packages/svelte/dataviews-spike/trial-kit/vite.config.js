import adapter from "@sveltejs/adapter-node";
import { sveltekit } from "@sveltejs/kit/vite";
import { defineConfig } from "vite";
import { coreAliases } from "../heldCore.ts";
import nameKeptQueries from "./nameKeptQueries.js";

export default defineConfig({
  plugins: [nameKeptQueries, sveltekit({ adapter: adapter() })],
  resolve: {
    dedupe: ["svelte"],
    alias: coreAliases,
  },
  server: { fs: { allow: ["../../../../../.."] } },
});
