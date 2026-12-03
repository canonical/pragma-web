import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // React components render into a DOM; happy-dom supplies one without
    // pulling a browser download into `bun install`, and renders a scene's
    // frames fast enough for the suite to stay quick. JSX is transformed
    // straight from tsconfig's `jsx: "react-jsx"`, so no Vite React plugin is
    // needed here.
    environment: "happy-dom",
    include: ["src/**/*.test.{ts,tsx}"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}"],
      // Stories, the documentation's recipes and the demo they play over are
      // what the package is shown with, not what it ships.
      exclude: [
        "src/**/*.stories.tsx",
        "src/**/*.test.{ts,tsx}",
        "src/docs/**",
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
