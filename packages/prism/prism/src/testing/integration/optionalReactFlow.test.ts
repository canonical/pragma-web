// @vitest-environment node
/**
 * React Flow is an optional peer dependency: only a site that imports the
 * Definitions lens, at `@canonical/prism/definitions`, installs it. This test
 * is a site's bundler without it: Vite builds each entry with every package
 * import left to the site except `@xyflow/react`, which cannot be resolved.
 * A bundler resolves dynamic imports too, so the root entry builds only if
 * nothing it reaches, statically or lazily, imports React Flow.
 */

import { isAbsolute, join } from "node:path";
import { build, type Plugin } from "vite";
import { describe, expect, it } from "vitest";

// Vitest runs each package's tests from the package's own folder.
const packageRoot = process.cwd();

const isReactFlow = (id: string): boolean => id.startsWith("@xyflow/react");

/** What a site without React Flow installed does when something imports it. */
const withoutReactFlow: Plugin = {
  name: "without-react-flow",
  enforce: "pre",
  resolveId(id) {
    if (isReactFlow(id)) {
      this.error(`Cannot resolve "${id}": @xyflow/react is not installed.`);
    }
    return null;
  },
};

const buildEntry = (entry: string) =>
  build({
    root: packageRoot,
    configFile: false,
    logLevel: "silent",
    plugins: [withoutReactFlow],
    build: {
      write: false,
      lib: { entry: join(packageRoot, entry), formats: ["es"] },
      rollupOptions: {
        external: (id) =>
          !isReactFlow(id) &&
          !id.startsWith(".") &&
          !id.startsWith("\0") &&
          !isAbsolute(id),
      },
    },
  });

describe("React Flow as an optional peer dependency", () => {
  it("is not needed to build the package root", async () => {
    await expect(buildEntry("src/index.ts")).resolves.toBeDefined();
  }, 120_000);

  it("is not needed to build the server step", async () => {
    await expect(buildEntry("src/server.ts")).resolves.toBeDefined();
  }, 120_000);

  it("is needed, by name, to build the Definitions lens", async () => {
    await expect(buildEntry("src/definitions.ts")).rejects.toThrow(
      /@xyflow\/react/,
    );
  }, 120_000);
});
