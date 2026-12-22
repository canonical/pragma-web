import { svelte } from "@sveltejs/vite-plugin-svelte";
import { defineConfig } from "vite";

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [svelte()],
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
