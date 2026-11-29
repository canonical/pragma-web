import { dirname, posix, win32 } from "node:path";
import { fileURLToPath } from "node:url";
import type { StorybookConfig } from "storybook/internal/types";

function getAbsolutePath(value: string): string {
  return dirname(fileURLToPath(import.meta.resolve(`${value}/package.json`)));
}

function getAddonPath(value: string): string {
  return dirname(fileURLToPath(import.meta.resolve(`${value}/manager`)));
}

/**
 * Write a resolved framework directory with forward slashes on Windows.
 *
 * Storybook framework presets recognise each other by package name in the
 * framework path (for example `includes("@storybook/sveltekit")`), which a
 * Windows path with backslashes never matches. A POSIX path is returned
 * unchanged, because a backslash there is part of a directory name.
 */
export function toFrameworkPath(
  path: string,
  platform: NodeJS.Platform = process.platform,
): string {
  return platform === "win32" ? path.replaceAll(win32.sep, posix.sep) : path;
}

function getFrameworkPath(value: string): string {
  return toFrameworkPath(getAbsolutePath(value));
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
