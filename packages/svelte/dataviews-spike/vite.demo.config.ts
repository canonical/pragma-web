import { svelte } from "@sveltejs/vite-plugin-svelte";
import { defineConfig } from "vite";
import { coreAliases } from "./heldCore.js";

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [svelte()],
  resolve: { alias: coreAliases },
  build: isSsrBuild
    ? {}
    : {
        outDir: ".demo/client",
        rolldownOptions: {
          input: { client: "src/demo/entry-client.ts" },
          output: {
            entryFileNames: "[name].js",
            chunkFileNames: "[name].js",
            assetFileNames: "[name][extname]",
          },
        },
      },
  ssr: { noExternal: true },
}));
