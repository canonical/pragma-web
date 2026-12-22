import { MotionScene } from "@canonical/react-motion-control";
import { act, cleanup, render } from "@testing-library/react";
import { Channel } from "storybook/internal/channels";
import type { Renderer, StoryContext } from "storybook/internal/types";
import { addons } from "storybook/preview-api";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  EVENT_LISTEN,
  EVENT_READY,
  EVENT_SCENES,
  PARAM_KEY,
  REPORT_INTERVAL,
} from "../constants.js";
import { frames, TURN_ON } from "../testing/fixtures.js";
import type { MotionControlGlobals, SceneReport } from "./types.js";
import withMotionControl from "./withMotionControl.js";

let channel: Channel;
let told: SceneReport[][];
let ready: number;

/** Renders a story of one scene through the decorator, in a view, with the addon's global and parameters. */
const renderStory = (
  globals: MotionControlGlobals = {},
  { viewMode = "story", parameters = {} } = {},
) =>
  render(
    withMotionControl(
      () => (
        <MotionScene scene={TURN_ON} autoPlay={false}>
          {frames}
        </MotionScene>
      ),
      {
        id: "story--default",
        viewMode,
        parameters,
        globals,
      } as unknown as StoryContext<Renderer>,
    ),
  );
const listen = (): void =>
  act(() => {
    channel.emit(EVENT_LISTEN, { listener: "panel", ticks: false });
    vi.advanceTimersByTime(REPORT_INTERVAL);
  });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  channel = new Channel({});
  told = [];
  ready = 0;
  channel.on(EVENT_SCENES, (reports: SceneReport[]) => told.push(reports));
  channel.on(EVENT_READY, () => {
    ready += 1;
  });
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
  it("joins the story's scenes to the manager, each laid out wherever it stands and with its screen alone", () => {
    const { container } = renderStory();
    listen();
    // The viewport says nothing, yet the scene is laid out: the manager hears of it at once.
    expect(told.at(-1)?.map((report) => report.scene.id)).toEqual(["turn-on"]);
    expect(container.querySelector("figure")?.className).toContain(
      "mo-no-caption",
    );
  });
  it("plays the scenes as the addon's global says", () => {
    const { container } = renderStory({
      motionControl: { reducedMotion: "always" },
    });
    // Under reduced motion a frame comes in at full strength from its first moment.
    expect(
      container.querySelector<HTMLElement>("[data-frame]")?.style.opacity,
    ).toBe("1");
  });
  it("holds the scenes at the pose the addon's global sets", async () => {
    const { container } = renderStory({ motionControl: { pose: "end" } });
    await act(async () => {});
    expect(
      container.querySelector("figure")?.getAttribute("data-motion-posed"),
    ).toBe("end");
  });
  it("holds the scenes of a story that sets no pose at their end while Chromatic takes its snapshot", async () => {
    vi.stubGlobal("navigator", { userAgent: "Mozilla/5.0 Chromatic" });
    const { container } = renderStory();
    await act(async () => {});
    expect(
      container.querySelector("figure")?.getAttribute("data-motion-posed"),
    ).toBe("end");
  });
  it("leaves a docs page as it is", () => {
    const { container } = renderStory({}, { viewMode: "docs" });
    listen();
    expect(ready).toBe(0);
    expect(told).toEqual([]);
    expect(container.querySelector("figure")?.className).not.toContain(
      "mo-no-",
    );
  });
  it("leaves a story that switches the addon off as it is", () => {
    const { container } = renderStory(
      {},
      { parameters: { [PARAM_KEY]: { disable: true } } },
    );
    listen();
    expect(ready).toBe(0);
    expect(container.querySelector("figure")?.className).not.toContain(
      "mo-no-",
    );
  });
});
