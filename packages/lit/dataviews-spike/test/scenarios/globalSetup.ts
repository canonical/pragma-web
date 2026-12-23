import { build } from "vite";

/** Build the server's half as Node loads it: Lit without a DOM. */
export default async function globalSetup(): Promise<void> {
  await build({
    mode: "server",
    logLevel: "error",
    build: {
      ssr: "test/scenarios/serverEntry.ts",
      outDir: "dist/scenarios",
      rollupOptions: {
        // A provider is known by its core's own registry: the page's core.
        external: /^@canonical\/dataviews-core/,
        output: { format: "cjs", entryFileNames: "server.cjs" },
      },
    },
  });
}
