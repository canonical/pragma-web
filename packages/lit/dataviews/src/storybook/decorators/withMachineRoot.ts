import type { Decorator } from "@storybook/web-components-vite";
import { html } from "lit";
import "../../lib/elements/DataViews/index.js";
import type { StoryProviderConfig, StoryWords } from "../types.js";
import useStoryProvider from "../useStoryProvider.js";

/**
 * Draw the story inside a `ds-data-views` over a machine provider set up by
 * `config`, read once when the story mounts, speaking the story's `messages`
 * arg when set.
 *
 * @param config - How the story's collection is set up.
 * @returns The decorator.
 */
export default function withMachineRoot(
  config: StoryProviderConfig = {},
): Decorator {
  return (story, { args }) =>
    html`<ds-data-views
      .provider=${useStoryProvider(config)}
      .messages=${(args as StoryWords).messages}
      >${story()}</ds-data-views
    >`;
}
