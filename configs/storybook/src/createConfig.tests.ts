import { posix } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import createConfig, { toFrameworkPath } from "./createConfig.js";

describe("createConfig", () => {
  it.each([
    ["react", "@storybook/react-vite"],
    ["svelte", "@storybook/svelte-vite"],
    ["sveltekit", "@storybook/sveltekit"],
    ["lit", "@storybook/web-components-vite"],
  ] as const)(
    "names the %s framework so its package name matches",
    (framework, name) => {
      expect(createConfig(framework).framework).toEqual({
        name: expect.stringContaining(name),
        options: {},
      });
    },
  );
});

describe("toFrameworkPath", () => {
  it("keeps a literal backslash in a POSIX path", () => {
    const path = posix.dirname(
      fileURLToPath(
        "file:///home/team%5Carchive/pragma/node_modules/@storybook/sveltekit/package.json",
        { windows: false },
      ),
    );
    expect(path).toBe(
      "/home/team\\archive/pragma/node_modules/@storybook/sveltekit",
    );
    expect(toFrameworkPath(path, "linux")).toBe(path);
  });

  it("writes a Windows path with forward slashes", () => {
    expect(
      toFrameworkPath(
        "H:\\pragma\\node_modules\\@storybook\\sveltekit",
        "win32",
      ),
    ).toBe("H:/pragma/node_modules/@storybook/sveltekit");
  });
});
