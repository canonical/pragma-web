import { useMemo } from "storybook/preview-api";
import createStoryProvider from "./createStoryProvider.js";
import type { MachineProvider, StoryProviderConfig } from "./types.js";

/**
 * One story's provider, built once for the mount: a story draws again as its
 * args change, and must not start over on another provider. Story-only, and
 * called from a story's render or decorator, where Storybook's hooks run.
 *
 * @param config - How the story's collection is set up, read once.
 * @returns The provider.
 */
export default function useStoryProvider(
  config?: StoryProviderConfig,
): MachineProvider {
  // The config is read once, when the story mounts.
  return useMemo(() => createStoryProvider(config), []);
}
