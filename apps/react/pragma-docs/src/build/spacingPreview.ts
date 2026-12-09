/**
 * The local spacing preview: with `PRISM_SPACING_WORKTREE` set, the Pragma
 * component packages and the private spacing styles come from a checkout of
 * the spacing branch, so every Pragma component on a page is drawn by the
 * same branch. It is a local preview only. A development server, a preview
 * client build and the server build the preview runs on may use it; any other
 * build refuses to compile rather than ship private spacing source.
 */

import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { normalizePath, type Plugin } from "vite";

export const SPACING_WORKTREE_ENV_VAR = "PRISM_SPACING_WORKTREE";

/** The component packages taken from the spacing checkout, by directory. */
const PACKAGE_DIRECTORIES = ["ds-global-form", "ds-global", "ds-app"] as const;

/** Sheets of the spacing branch that the regular styles do not carry. */
const SPACING_SHEETS = [
  "styles/main/src/private.spacing.primitive.css",
  "styles/main/src/private.spacing.modifiers.css",
  "styles/main/src/spacing-roles.css",
  "styles/typography/src/index.css",
] as const;

/**
 * The spacing checkout this build may use, or `undefined` for the regular
 * package dependencies.
 *
 * @throws When the variable is set for a build other than the local preview
 *   client (`--mode preview`) or the server build (`--mode server`).
 */
export const resolveSpacingWorktree = ({
  command,
  mode,
  worktree,
}: {
  command: "build" | "serve";
  mode: string;
  worktree: string | undefined;
}): string | undefined => {
  const path = worktree?.trim() || undefined;
  if (path === undefined) return undefined;
  if (command === "serve" || mode === "preview" || mode === "server") {
    return path;
  }
  throw new Error(
    `${SPACING_WORKTREE_ENV_VAR} is a local preview of private spacing source and ` +
      `cannot be used for a "${mode}" build. Unset it, or use build:client:preview.`,
  );
};

/**
 * Aliases that resolve `@canonical/react-ds-global`, `-ds-app` and
 * `-ds-global-form`, and any built file inside them (such as a stylesheet),
 * to the spacing checkout's source.
 */
export const spacingAliases = (
  worktree: string,
): { find: RegExp; replacement: string }[] => {
  const packages = normalizePath(resolve(worktree, "packages/react"));
  const names = PACKAGE_DIRECTORIES.join("|");
  return [
    {
      find: new RegExp(`^@canonical/react-(${names})$`),
      replacement: `${packages}/$1/src/index.ts`,
    },
    {
      find: new RegExp(`^@canonical/react-(${names})/dist/esm/(.+)$`),
      replacement: `${packages}/$1/src/$2`,
    },
  ];
};

/**
 * Checks the checkout and fills the app's spacing module with the private
 * spacing sheets. Without the preview the module stays empty.
 */
export const createSpacingPreviewPlugin = (
  worktree: string,
  spacingModule: string,
): Plugin => {
  const packages = normalizePath(resolve(worktree, "packages"));
  const module = normalizePath(spacingModule);
  return {
    name: "pragma-docs-spacing-preview",
    enforce: "pre",
    buildStart() {
      const missing = PACKAGE_DIRECTORIES.map(
        (name) => `${packages}/react/${name}/src/index.ts`,
      )
        .concat(SPACING_SHEETS.map((sheet) => `${packages}/${sheet}`))
        .filter((file) => !existsSync(file));
      if (missing.length > 0) {
        this.error(
          `${SPACING_WORKTREE_ENV_VAR} must point to a spacing checkout; missing ${missing.join(", ")}.`,
        );
      }
    },
    load(id) {
      if (normalizePath(id) !== module) return;
      return SPACING_SHEETS.map(
        (sheet) => `import ${JSON.stringify(`${packages}/${sheet}`)};`,
      ).join("\n");
    },
  };
};
