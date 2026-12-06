import type { ReactNode } from "react";
import type {
  Renderer,
  StoryContext,
  PartialStoryFn as StoryFunction,
} from "storybook/internal/types";
import { addons } from "storybook/preview-api";
import { KEY_LAZY, KEY_REDUCED_MOTION } from "../constants.js";
import { Bridge } from "./Bridge/index.js";
import readSetting from "./readSetting.js";

/**
 * Wraps a story so its motion scenes take the toolbar's settings and answer the addon's panels. The addon's
 * preview adds it to every story; a Storybook that loads the preview annotations some other way adds it to
 * its own `decorators`.
 */
const withMotionControl = (
  StoryFn: StoryFunction<Renderer>,
  context: StoryContext<Renderer>,
) => (
  <Bridge
    key={context.id}
    channel={addons.getChannel()}
    reducedMotion={readSetting(context.globals[KEY_REDUCED_MOTION])}
    lazy={readSetting(context.globals[KEY_LAZY])}
  >
    {StoryFn() as ReactNode}
  </Bridge>
);

export default withMotionControl;
