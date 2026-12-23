import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    include: ["src/**/*.test.ts", "testing/**/*.test.ts"],
    environment: "node",
    // Files share a worker's modules, since loading them took longer than the
    // tests did. A test must therefore put back any global it changes.
    isolate: false,
    // Unmeasured: index files, tests, types and the keyboard suites.
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts", "testing/**/*.ts"],
      exclude: [
        "**/index.ts",
        "**/*.test.ts",
        "**/*.d.ts",
        "**/types.ts",
        "testing/keyboard/**",
      ],
      thresholds: {
        branches: 100,
        functions: 100,
        lines: 100,
        statements: 100,
      },
    },
  },
});
