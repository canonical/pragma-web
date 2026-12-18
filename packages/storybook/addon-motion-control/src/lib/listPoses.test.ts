import { buildTimeline } from "@canonical/motion-control/timeline";
import { describe, expect, it } from "vitest";
import { TURN_ON, TURN_ON_AND_OFF } from "../testing/fixtures.js";
import listPoses from "./listPoses.js";

describe("listPoses", () => {
  it("lists each frame of a scene by its name, with the step that shows it", () => {
    expect([...listPoses(buildTimeline(TURN_ON, () => ""))]).toEqual([
      ["settings.off", 0],
      ["settings.on", 2],
    ]);
  });
  it("names a frame the scene shows again by which time it is", () => {
    expect([...listPoses(buildTimeline(TURN_ON_AND_OFF, () => ""))]).toEqual([
      ["settings.off", 0],
      ["settings.on", 2],
      ["settings.off#2", 4],
    ]);
  });
  it("leaves out, and does not count, a frame that lasts no time", () => {
    const timeline = buildTimeline(
      {
        ...TURN_ON,
        steps: [
          { frame: "settings.off", hold: 0 },
          { frame: "settings.on" },
          { frame: "settings.off" },
        ],
      },
      () => "",
    );
    expect([...listPoses(timeline)]).toEqual([
      ["settings.on", 1],
      ["settings.off", 2],
    ]);
  });
});
