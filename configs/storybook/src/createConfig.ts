import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { StorybookConfig } from "storybook/internal/types";
import normalizeFrameworkPath from "./normalizeFrameworkPath.js";

function getAbsolutePath(value: string): string {
  return dirname(fileURLToPath(import.meta.resolve(`${value}/package.json`)));
}

function getAddonPath(value: string): string {
  return dirname(fileURLToPath(import.meta.resolve(`${value}/manager`)));
}

/**
 * Resolve a framework from the project Storybook runs in, and from this
 * package only when the project does not install it.
 *
 * Storybook 11's server-side docgen reads the `typescript` package from where
 * the framework is installed. Resolved from here, every project would get this
 * package's copy of the framework and with it this package's TypeScript, which
 * is TypeScript 7: the Svelte and Web Components docgen cannot use it, so a
 * Svelte package on TypeScript 6 would lose its Controls and args tables.
 * Resolved from the project, the framework reads the project's TypeScript.
 */
function getFrameworkPath(value: string): string {
  let path: string;
  try {
    const projectRequire = createRequire(join(process.cwd(), "package.json"));
    path = dirname(projectRequire.resolve(`${value}/package.json`));
  } catch {
    path = getAbsolutePath(value);
  }
  return normalizeFrameworkPath(path);
}

type StorybookFrameworkConfig = {
  framework: string;
  addons: StorybookConfig["addons"];
};

// Svelte CSF ships inside `@storybook/svelte-vite` and `@storybook/sveltekit`
// from Storybook 11, which refuses to start while `@storybook/addon-svelte-csf`
// is still registered, so the Svelte frameworks need no extra addon.
const frameworks = {
  react: {
    framework: getFrameworkPath("@storybook/react-vite"),
    addons: [],
  },
  svelte: {
    framework: getFrameworkPath("@storybook/svelte-vite"),
    addons: [],
  },
  sveltekit: {
    framework: getFrameworkPath("@storybook/sveltekit"),
    addons: [],
  },
  lit: {
    framework: getFrameworkPath("@storybook/web-components-vite"),
    addons: [],
  },
} as const satisfies Record<string, StorybookFrameworkConfig>;

type StorySorts = NonNullable<StorybookConfig["storySorts"]>;

/**
 * The sidebar order every Storybook gets unless it passes its own
 * `storySorts`: the `Documentation` folder first, with its `Introduction` page
 * on top, then the ontology tiers (`subcomponents` → `components` → `groups` →
 * `patterns`), then the non-tier machinery (`common`, `utils`), and finally a
 * `_work_in_progress` folder for stories not yet ready for their tier. Only
 * top-level folders are listed; every story is expected to be foldered.
 *
 * Storybook 11 reads the order from `main` (`storySorts`) rather than from
 * `parameters.options.storySort` in each project's `preview.ts`, and evaluates
 * `main` instead of parsing it, so the order is shared from here.
 */
export const defaultStorySorts = [
  {
    order: [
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
  },
] satisfies StorySorts;

type CreateConfigOptions = {
  staticDirs?: string[];
  extraAddons?: string[];
  projectName?: string;
  projectLogo?: string;
  refs?: StorybookConfig["refs"];
  /** Replaces {@link defaultStorySorts} as this Storybook's sidebar order. */
  storySorts?: StorySorts;
};

function createConfig<T extends keyof typeof frameworks>(
  framework: T,
  options?: CreateConfigOptions,
): StorybookConfig {
  const opts = options ?? {};
  return {
    stories: [
      "../src/**/*.mdx",
      "../src/**/*.stories.@(js|jsx|mjs|ts|tsx|svelte)",
    ],
    storySorts: opts.storySorts ?? defaultStorySorts,
    addons: [
      getAbsolutePath("@chromatic-com/storybook"),
      getAbsolutePath("@storybook/addon-docs"),
      getAbsolutePath("@storybook/addon-a11y"),
      getAbsolutePath("@storybook/addon-vitest"),
      getAddonPath("@canonical/storybook-addon-utils"),
      getAddonPath("@canonical/storybook-addon-shell-theme"),
      ...frameworks[framework].addons,
      ...(opts.extraAddons ?? []),
    ],
    framework: {
      name: frameworks[framework].framework,
      options: {},
    },
    // Establish the full-height chain in the preview iframe so components with
    // `height: 100%` (e.g. application layouts, SideNavigation) resolve against
    // a real height. Storybook does not set this by default.
    previewHead: (head) =>
      `${head}\n<style>html, body, #storybook-root, #root-inner, #root { height: 100%; }</style>`,
    core: {
      disableTelemetry: true,
    },
    // Storybook's backgrounds toolbar only repaints the canvas; it does not
    // change the colour scheme the tokens resolve against, so "light" on a dark
    // OS paints dark-scheme content on a light canvas. Light and dark are
    // switched with the scheme control of @canonical/storybook-addon-utils.
    features: {
      backgrounds: false,
    },
    typescript: {
      check: true,
    },
    staticDirs: [
      ...(opts.staticDirs ?? []),
      getAbsolutePath("@canonical/ds-assets"),
    ],
    env: {
      PROJECT_NAME: opts.projectName ?? "",
      PROJECT_LOGO: opts.projectLogo ?? "",
    },
    ...(opts.refs ? { refs: opts.refs } : {}),
  };
}

export default createConfig;
