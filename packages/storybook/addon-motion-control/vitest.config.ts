import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // The panels and the bridge render into a DOM; happy-dom supplies one without a browser download, as for
    // `@canonical/react-motion-control`, whose scenes the tests play. JSX is transformed straight from
    // tsconfig's `jsx: "react-jsx"`.
    environment: "happy-dom",
    include: ["src/**/*.test.{ts,tsx}"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}"],
      // Stories and the scene they play over are what the addon is shown with, not what it ships.
      exclude: [
        "src/**/*.stories.tsx",
        "src/**/*.test.{ts,tsx}",
        "src/testing/**",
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
