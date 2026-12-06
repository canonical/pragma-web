import { MotionScene } from "@canonical/react-motion-control";
import { act, cleanup, render } from "@testing-library/react";
import type { Renderer, StoryContext } from "storybook/internal/types";
import { addons, mockChannel } from "storybook/preview-api";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  EVENT_SCENES,
  KEY_LAZY,
  KEY_REDUCED_MOTION,
  REPORT_INTERVAL,
} from "../constants.js";
import { frames, TURN_ON } from "../testing/fixtures.js";
import type { SceneReport } from "./types.js";
import withMotionControl from "./withMotionControl.js";

let told: SceneReport[][];

/** Renders a story of one scene through the decorator, with the toolbar's globals. */
const renderStory = (globals: Record<string, unknown>) =>
  render(
    withMotionControl(
      () => (
        <MotionScene scene={TURN_ON} autoPlay={false}>
          {frames}
        </MotionScene>
      ),
      { id: "story--default", globals } as unknown as StoryContext<Renderer>,
    ),
  );

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  const channel = mockChannel();
  told = [];
  channel.on(EVENT_SCENES, (reports: SceneReport[]) => told.push(reports));
  addons.setChannel(channel);
  // A viewport that never says what is in it: a scene that watches it is never drawn.
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe(): void {}
      disconnect(): void {}
    },
  );
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("withMotionControl", () => {
  it("joins the story's scenes to the manager, with the toolbar's settings", () => {
    renderStory({ [KEY_LAZY]: "off", [KEY_REDUCED_MOTION]: "on" });
    act(() => {
      vi.advanceTimersByTime(REPORT_INTERVAL);
    });
    expect(told.at(-1)?.map((report) => report.scene.id)).toEqual(["turn-on"]);
  });
  it("leaves the scenes to themselves at the default settings", () => {
    renderStory({ [KEY_LAZY]: "default", [KEY_REDUCED_MOTION]: "default" });
    act(() => {
      vi.advanceTimersByTime(REPORT_INTERVAL);
    });
    // The scene watches the viewport, which says nothing: it is never laid out, so the manager hears of none.
    expect(told).toEqual([[]]);
  });
});
