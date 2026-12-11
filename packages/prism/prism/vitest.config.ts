import { fileURLToPath } from "node:url";
import { reactTestConfig } from "@canonical/vitest-config-react";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// biome-ignore lint/suspicious/noExplicitAny: Vite 8 plugin types are incompatible with vitest's Vite 7 re-exports
const plugins: any[] = [react()];

// The contract ships its SDL in `schema/` without exporting it (it offers
// `readContractSdl`, which reads the file with node:fs). The fixtures' schema
// runs in the browser too, so it imports the file raw through this alias.
const contractSchema = fileURLToPath(
  new URL("../../schema", import.meta.resolve("@canonical/prism-contract")),
);

export default defineConfig({
  plugins,
  resolve: {
    alias: { "@canonical/prism-contract/schema": contractSchema },
  },
  test: reactTestConfig({
    glob: "test",
    ssr: true,
    coverage: {
      // The graphql and searchQuery folders hold the fragments and the query:
      // each module is a tag relay-compiler reads, never run, and its
      // compiled artifact.
      exclude: [
        "src/testing/**",
        "src/lib/graphql/**",
        "src/lib/searchQuery/**",
        "**/*.stories.tsx",
      ],
      // The measured floor; raise it as tests are added, never lower it.
      thresholds: { statements: 95, branches: 85 },
    },
    setupFiles: ["./vitest.setup.ts"],
    plugins,
  }),
});
