// @vitest-environment node
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { build, type Metafile } from "esbuild";
import { globalPackages } from "storybook/internal/manager/globals";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// The manager entry as the package ships it: compiled by the package's own build configuration, as
// `build:package` compiles it to `dist/esm`, into a folder of the test's own, then bundled as Storybook's
// manager builder bundles an addon: every package the manager provides is left to it, and everything else is
// put in the bundle.
const root = fileURLToPath(new URL("..", import.meta.url));
const out = mkdtempSync(join(tmpdir(), "addon-motion-control-"));
let metafile: Metafile;

beforeAll(async () => {
  execFileSync(
    join(root, "node_modules", ".bin", "tsc"),
    [
      "-p",
      "tsconfig.build.json",
      "--outDir",
      join(out, "esm"),
      "--declarationDir",
      join(out, "types"),
    ],
    { cwd: root },
  );
  const result = await build({
    entryPoints: [join(out, "esm", "manager.js")],
    bundle: true,
    write: false,
    format: "esm",
    platform: "browser",
    external: globalPackages,
    // The compiled files are outside the package: its packages are found where the package has them.
    nodePaths: [join(root, "node_modules")],
    metafile: true,
    logLevel: "silent",
  });
  metafile = result.metafile;
});
afterAll(() => {
  rmSync(out, { recursive: true, force: true });
});

describe("the manager's bundle, from the files the package ships", () => {
  it("builds, importing only what the manager provides", () => {
    const imports = Object.values(metafile.outputs).flatMap((output) =>
      output.imports.map(({ path }) => path),
    );
    expect(imports.length).toBeGreaterThan(0);
    expect(
      imports.filter((path) => !(globalPackages as string[]).includes(path)),
    ).toEqual([]);
  });
  it("is made of the compiled files, and holds no preview code, no React package of its own and no JSX runtime", () => {
    const inputs = Object.keys(metafile.inputs);
    expect(inputs.some((input) => input.endsWith("esm/manager.js"))).toBe(true);
    expect(
      inputs.filter((input) =>
        /react-motion-control|react-dom|jsx-runtime|\/react\/|Bridge|withMotionControl|recordScene|preview/.test(
          input,
        ),
      ),
    ).toEqual([]);
  });
});
