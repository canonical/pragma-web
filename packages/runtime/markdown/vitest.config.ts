import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    include: ["src/**/*.test.ts"],
    environment: "node",
    // Whether coverage instruments the code, which slows it unevenly: the
    // reading-time test skips its growth measure then.
    provide: {
      coverage: process.argv.some((argument) =>
        argument.startsWith("--coverage"),
      ),
    },
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      exclude: ["**/index.ts", "**/*.test.ts", "**/*.d.ts", "**/types.ts"],
      thresholds: {
        branches: 100,
        functions: 100,
        lines: 100,
        statements: 100,
      },
    },
  },
});
