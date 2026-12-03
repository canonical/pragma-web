import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["src/**/*.test.ts", "testing/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts", "testing/**/*.ts"],
      exclude: [
        "**/index.ts", // barrel re-exports
        "**/*.test.ts", // test files
        "**/*.d.ts", // type declarations
        "**/types.ts", // type-only files
        "src/cli.ts", // entry file a tool loads: reads arguments and files, prints
        "src/global.ts", // entry file a tool loads: puts the library on a page as one script
      ],
      thresholds: {
        statements: 100,
        branches: 100,
        functions: 100,
        lines: 100,
      },
    },
  },
});
