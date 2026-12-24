import { viteFinal } from "@storybook/svelte-vite/preset";
import type { PluginOption } from "vite";

/** What Storybook's preset asks of the configuration it is part of. */
const OPTIONS = {
  presetsList: [],
  presets: {
    apply: async (name: string, fallback?: unknown): Promise<unknown> => {
      if (name === "framework") return "@storybook/svelte-vite";
      // The args tables are read on Storybook's server, not compiled in.
      if (name === "features") return { docgenServer: true };
      return fallback;
    },
  },
};

/**
 * Compile `*.stories.svelte` as Storybook does, so that a test imports the
 * stories Storybook loads: the parameters a story ends with are the
 * compiler's work as much as the story's.
 *
 * @returns The plugins Storybook's own Svelte preset adds.
 */
export default async function compileStories(): Promise<PluginOption[]> {
  const { plugins = [] } = await (
    viteFinal as unknown as (
      config: { plugins: PluginOption[] },
      options: typeof OPTIONS,
    ) => Promise<{ plugins?: PluginOption[] }>
  )({ plugins: [] }, OPTIONS);
  return plugins;
}
