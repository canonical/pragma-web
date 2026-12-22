import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import type { StorybookConfig } from "storybook/internal/types";
import normalizeFrameworkPath from "./normalizeFrameworkPath.js";

function getAbsolutePath(value: string): string {
  return dirname(fileURLToPath(import.meta.resolve(`${value}/package.json`)));
}

function getAddonPath(value: string): string {
  return dirname(fileURLToPath(import.meta.resolve(`${value}/manager`)));
}

function getFrameworkPath(value: string): string {
  return normalizeFrameworkPath(getAbsolutePath(value));
}

type StorybookFrameworkConfig = {
  framework: string;
  addons: StorybookConfig["addons"];
};

const frameworks = {
  react: {
    framework: getFrameworkPath("@storybook/react-vite"),
    addons: [],
  },
  svelte: {
    framework: getFrameworkPath("@storybook/svelte-vite"),
    addons: [getAbsolutePath("@storybook/addon-svelte-csf")],
  },
  sveltekit: {
    framework: getFrameworkPath("@storybook/sveltekit"),
    addons: [getAbsolutePath("@storybook/addon-svelte-csf")],
  },
  lit: {
    framework: getFrameworkPath("@storybook/web-components-vite"),
    addons: [],
  },
} as const satisfies Record<string, StorybookFrameworkConfig>;

type CreateConfigOptions = {
  staticDirs?: string[];
  extraAddons?: string[];
  projectName?: string;
  projectLogo?: string;
  refs?: StorybookConfig["refs"];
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
