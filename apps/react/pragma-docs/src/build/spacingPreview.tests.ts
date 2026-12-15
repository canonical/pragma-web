// @vitest-environment node

/**
 * The spacing preview's build guard and package resolution: private spacing
 * source may reach the dev server, the preview client build and the server
 * build the preview runs on, and nothing else.
 */

import { resolve } from "node:path";
import { normalizePath } from "vite";
import { describe, expect, it } from "vitest";
import { resolveSpacingWorktree, spacingAliases } from "./spacingPreview.js";

const worktree = "/checkouts/spacing";
const packages = normalizePath(resolve(worktree, "packages/react"));

describe("resolveSpacingWorktree", () => {
  it("leaves every build on the regular packages when unset", () => {
    for (const value of [undefined, "", " "]) {
      expect(
        resolveSpacingWorktree({
          command: "build",
          mode: "production",
          worktree: value,
        }),
      ).toBeUndefined();
    }
  });

  it.each([
    { command: "serve", mode: "development" },
    { command: "serve", mode: "test" },
    { command: "build", mode: "preview" },
    { command: "build", mode: "server" },
  ] as const)("allows the local preview ($command, $mode)", (build) => {
    expect(resolveSpacingWorktree({ ...build, worktree })).toBe(worktree);
  });

  it.each(["production", "staging"])("refuses a %s client build", (mode) => {
    expect(() =>
      resolveSpacingWorktree({ command: "build", mode, worktree }),
    ).toThrow(/PRISM_SPACING_WORKTREE/);
  });
});

describe("spacingAliases", () => {
  const resolveId = (id: string): string | undefined => {
    for (const { find, replacement } of spacingAliases(worktree)) {
      if (find.test(id)) return id.replace(find, replacement);
    }
    return undefined;
  };

  it("sends each component package to the checkout's source", () => {
    expect(resolveId("@canonical/react-ds-global")).toBe(
      `${packages}/ds-global/src/index.ts`,
    );
    expect(resolveId("@canonical/react-ds-app")).toBe(
      `${packages}/ds-app/src/index.ts`,
    );
    expect(resolveId("@canonical/react-ds-global-form")).toBe(
      `${packages}/ds-global-form/src/index.ts`,
    );
  });

  it("maps built files, such as stylesheets, to their sources", () => {
    expect(
      resolveId("@canonical/react-ds-global-form/dist/esm/index.css"),
    ).toBe(`${packages}/ds-global-form/src/index.css`);
  });

  it("leaves other packages alone", () => {
    expect(resolveId("@canonical/react-hooks")).toBeUndefined();
    expect(resolveId("@canonical/styles")).toBeUndefined();
    expect(resolveId("@canonical/react-ds-global-extra")).toBeUndefined();
  });
});
