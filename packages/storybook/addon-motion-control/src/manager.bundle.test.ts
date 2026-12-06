// @vitest-environment node
import { fileURLToPath } from "node:url";
import { build, type Metafile } from "esbuild";
import { globalPackages } from "storybook/internal/manager/globals";
import { beforeAll, describe, expect, it } from "vitest";

// The manager entry, bundled as Storybook's manager builder bundles an addon: every package the manager
// provides is left to it, and everything else is put in the bundle.
let metafile: Metafile;

beforeAll(async () => {
  const result = await build({
    entryPoints: [fileURLToPath(new URL("./manager.tsx", import.meta.url))],
    bundle: true,
    write: false,
    format: "esm",
    platform: "browser",
    external: globalPackages,
    metafile: true,
    logLevel: "silent",
  });
  metafile = result.metafile;
});

describe("the manager's bundle", () => {
  it("builds, importing only what the manager provides", () => {
    const imports = Object.values(metafile.outputs).flatMap((output) =>
      output.imports.map(({ path }) => path),
    );
    expect(imports.length).toBeGreaterThan(0);
    expect(
      imports.filter((path) => !(globalPackages as string[]).includes(path)),
    ).toEqual([]);
  });
  it("holds no preview code, no React package of its own and no JSX runtime", () => {
    expect(
      Object.keys(metafile.inputs).filter((input) =>
        /react-motion-control|react-dom|jsx-runtime|\/react\/|Bridge|withMotionControl|recordScene|preview/.test(
          input,
        ),
      ),
    ).toEqual([]);
  });
});
