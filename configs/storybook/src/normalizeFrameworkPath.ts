import { posix, win32 } from "node:path";

/**
 * Write a resolved framework directory with forward slashes on Windows.
 *
 * Storybook framework presets recognise each other by package name in the
 * framework path (for example `includes("@storybook/sveltekit")`), which a
 * Windows path with backslashes never matches. A POSIX path is returned
 * unchanged, because a backslash there is part of a directory name.
 */
export default function normalizeFrameworkPath(
  path: string,
  platform: NodeJS.Platform = process.platform,
): string {
  return platform === "win32" ? path.replaceAll(win32.sep, posix.sep) : path;
}
