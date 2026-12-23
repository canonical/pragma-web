import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createConfig } from "@canonical/storybook-config";

const CONFIG_DIR = dirname(fileURLToPath(import.meta.url));

function getAddonPath(value: string): string {
  return dirname(fileURLToPath(import.meta.resolve(`${value}/manager`)));
}

const PACKAGES_ROOT = "../../../../packages/svelte";

/**
 * Every Svelte component library composed into the hub. `title` becomes the
 * sidebar section each package's stories are filed under.
 */
const packages = [
  { dir: "ds-global", title: "Global" },
  { dir: "ds-global-form", title: "Global Form" },
  { dir: "ds-app", title: "App" },
  { dir: "ds-app-launchpad", title: "App Launchpad" },
  { dir: "ds-app-workplace", title: "App Workplace" },
  { dir: "markdown", title: "Markdown" },
] as const;

/**
 * Storybook's default `files` glob for a directory specifier does not match
 * Svelte CSF, so it is spelled out.
 */
const STORY_FILES = "**/*.@(mdx|stories.@(js|ts|svelte))";

const config = createConfig("svelte", {
  projectName: "Pragma Design System — Svelte",
  // Storybook fails the build on a static directory that does not exist, and
  // not every package ships assets.
  staticDirs: packages.flatMap(({ dir }) => {
    const base = `${PACKAGES_ROOT}/${dir}`;
    return [`${base}/src/assets`, `${base}/public`].filter((path) =>
      existsSync(resolve(CONFIG_DIR, path)),
    );
  }),
  extraAddons: [getAddonPath("@canonical/storybook-addon-msw")],
  // Storybook 11 reads the sidebar order from `main`, so the hub's order —
  // its own pages first, then one section per library, each in tier order —
  // is set here.
  storySorts: [
    {
      order: [
        "Introduction",
        "Docs",
        ["Getting Started", "Tooling", "*"],
        "Global",
        [
          "Documentation",
          ["Introduction", "*"],
          "subcomponents",
          "components",
          "groups",
          "patterns",
          "common",
          "utils",
          "_work_in_progress",
        ],
        "Global Form",
        "App",
        "App Launchpad",
        "App Workplace",
        "Markdown",
      ],
    },
  ],
});

export default {
  ...config,
  stories: [
    { directory: "../src", files: STORY_FILES, titlePrefix: "" },
    // The tooling pages are framework-agnostic: share them with the React hub
    // rather than keeping two copies.
    {
      directory: "../../../react/storybook-hub/src/docs",
      files: "@(CLI|AIEditors).mdx",
      titlePrefix: "",
    },
    ...packages.map(({ dir, title }) => ({
      directory: `${PACKAGES_ROOT}/${dir}/src`,
      files: STORY_FILES,
      titlePrefix: title,
    })),
  ],
};
