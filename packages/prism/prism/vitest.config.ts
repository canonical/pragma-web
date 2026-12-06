import { reactTestConfig } from "@canonical/vitest-config-react";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// biome-ignore lint/suspicious/noExplicitAny: Vite 8 plugin types are incompatible with vitest's Vite 7 re-exports
const plugins: any[] = [react()];

// The lenses and the helpers they share meet the standard's 100%, per glob,
// which Vitest's thresholds accept beside the totals. The rest of the package
// is held at its measured floor, to be raised as tests are added and never
// lowered.
const thresholds = {
  statements: 99.5,
  branches: 97.5,
  functions: 100,
  lines: 100,
  "src/lib/{Answer,byName,Definitions,EntityLens,hydration,warmQuery}/**": {
    statements: 100,
    branches: 100,
    functions: 100,
    lines: 100,
  },
};

export default defineConfig({
  plugins,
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
      thresholds,
    },
    setupFiles: ["./vitest.setup.ts"],
    plugins,
  }),
});
