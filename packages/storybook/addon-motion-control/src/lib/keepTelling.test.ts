import {
  CURRENT_STORY_WAS_SET,
  STORY_CHANGED,
} from "storybook/internal/core-events";
import { mockChannel } from "storybook/preview-api";
import { beforeEach, describe, expect, it } from "vitest";
import {
  EVENT_LISTEN,
  EVENT_READY,
  EVENT_RELEASE,
  EVENT_SCENES,
} from "../constants.js";
import { TURN_ON } from "../testing/fixtures.js";
import makeReport from "../testing/makeReport.js";
import keepTelling from "./keepTelling.js";
import type { SceneReport } from "./types.js";

const reports = [makeReport(TURN_ON, { pose: "settings.gone" })];
let channel: ReturnType<typeof mockChannel>;
let told: SceneReport[][];
const listen = (listener: string): void =>
  channel.emit(EVENT_LISTEN, { listener, ticks: false });

beforeEach(() => {
  channel = mockChannel();
  told = [];
  channel.on(EVENT_SCENES, (scenes: SceneReport[]) => told.push(scenes));
});

describe("keepTelling", () => {
  it("tells a listener that comes after the story has gone what scenes it had", () => {
    keepTelling(channel, reports);
    expect(told).toEqual([]);
    listen("lint");
    expect(told).toEqual([reports]);
  });
  it("tells each listener once, however often it says it still listens, and again once it stopped and came back", () => {
    keepTelling(channel, reports);
    listen("lint");
    listen("lint");
    listen("lint-title");
    expect(told).toHaveLength(2);
    channel.emit(EVENT_RELEASE, "lint");
    listen("lint");
    expect(told).toHaveLength(3);
  });
  it("ends when a story's bridge is in the page, or another story is chosen", () => {
    for (const end of [EVENT_READY, STORY_CHANGED, CURRENT_STORY_WAS_SET]) {
      keepTelling(channel, reports);
      channel.emit(end);
      listen(end);
    }
    expect(told).toEqual([]);
  });
  it("ends at once when asked to", () => {
    const stop = keepTelling(channel, reports);
    stop();
    listen("lint");
    expect(told).toEqual([]);
  });
});
