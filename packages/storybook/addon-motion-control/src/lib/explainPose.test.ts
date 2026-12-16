import { buildTimeline } from "@canonical/motion-control/timeline";
import { describe, expect, it } from "vitest";
import { TURN_ON_AND_OFF } from "../testing/fixtures.js";
import explainPose from "./explainPose.js";

describe("explainPose", () => {
  it("names the scene and the pose, and lists the poses the scene has", () => {
    expect(
      explainPose(
        TURN_ON_AND_OFF,
        buildTimeline(TURN_ON_AND_OFF, () => ""),
        "settings.gone",
      ),
    ).toBe(
      'scene turn-on-and-off: the pose "settings.gone" names no frame the scene shows. Its poses are start, settings.off, settings.on, settings.off#2, end.',
    );
  });
});
