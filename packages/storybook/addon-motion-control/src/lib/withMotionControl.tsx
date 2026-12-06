import type { ReactNode } from "react";
import type {
  Renderer,
  StoryContext,
  PartialStoryFn as StoryFunction,
} from "storybook/internal/types";
import { addons } from "storybook/preview-api";
import { PARAM_KEY } from "../constants.js";
import { Bridge } from "./Bridge/index.js";
import readGlobals from "./readGlobals.js";
import type { MotionGlobals } from "./types.js";

/**
 * Wraps a story so its motion scenes take the toolbar's settings and answer the addon's panels. The addon's
 * preview adds it to every story; a Storybook that loads the preview annotations some other way adds it to
 * its own `decorators`. A docs page, and a story whose `parameters.motionControl.disable` is set, are left as
 * they are.
 */
const withMotionControl = (
  StoryFn: StoryFunction<Renderer>,
  context: StoryContext<Renderer>,
) => {
  const story = StoryFn() as ReactNode;
  if (context.viewMode === "docs" || context.parameters?.[PARAM_KEY]?.disable) {
    return story;
  }
  return (
    <Bridge
      key={context.id}
      channel={addons.getChannel()}
      {...readGlobals(context.globals as MotionGlobals)}
    >
      {story}
    </Bridge>
  );
};

export default withMotionControl;
