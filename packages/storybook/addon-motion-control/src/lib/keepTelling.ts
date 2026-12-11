import type { Channel } from "storybook/internal/channels";
import {
  CURRENT_STORY_WAS_SET,
  STORY_CHANGED,
} from "storybook/internal/core-events";
import {
  EVENT_LISTEN,
  EVENT_READY,
  EVENT_RELEASE,
  EVENT_SCENES,
} from "../constants.js";
import type { Listening, SceneReport } from "./types.js";

/** What ends the telling: a story's bridge in the page, this story's again or another's, or another story chosen. */
const ENDS = [EVENT_READY, STORY_CHANGED, CURRENT_STORY_WAS_SET];

/**
 * Goes on telling the manager what scenes a story had once the story has failed and gone from the page, as one
 * that cannot be shown at its pose has. A listener that comes then, as the lint panel opened to see what is
 * wrong, is told once, and again if it stops and comes back. It ends when a story is shown again.
 *
 * @param channel - The Storybook channel between the story and the manager.
 * @param reports - The scenes the story had.
 * @returns A way to end it at once.
 * @note Impure: it listens to the channel until it ends.
 */
export default function keepTelling(
  channel: Channel,
  reports: SceneReport[],
): () => void {
  const told = new Set<string>();
  const tell = ({ listener }: Listening): void => {
    if (told.has(listener)) return;
    told.add(listener);
    channel.emit(EVENT_SCENES, reports);
  };
  const forget = (listener: string): void => {
    told.delete(listener);
  };
  const stop = (): void => {
    channel.off(EVENT_LISTEN, tell);
    channel.off(EVENT_RELEASE, forget);
    for (const event of ENDS) channel.off(event, stop);
  };
  channel.on(EVENT_LISTEN, tell);
  channel.on(EVENT_RELEASE, forget);
  for (const event of ENDS) channel.on(event, stop);
  return stop;
}
