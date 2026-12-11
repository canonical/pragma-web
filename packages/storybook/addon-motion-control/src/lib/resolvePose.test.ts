import { buildTimeline, locateTime } from "@canonical/motion-control/timeline";
import { describe, expect, it } from "vitest";
import { SETTLED } from "../constants.js";
import { TURN_OFF, TURN_ON, TURN_ON_AND_OFF } from "../testing/fixtures.js";
import resolvePose from "./resolvePose.js";

const lay = (scene = TURN_ON) => buildTimeline(scene, () => "");
/** The step a pose shows, and how far into it. */
const locate = (pose: string, scene = TURN_ON) => {
  const timeline = lay(scene);
  return locateTime(timeline, resolvePose(timeline, pose) as number);
};

describe("resolvePose", () => {
  it("takes start for the first frame, settled: the end of its own step, before the next begins", () => {
    expect(locate("start")).toEqual({ index: 0, progress: SETTLED });
  });
  it("takes end for the scene's last moment, the end of its last step", () => {
    expect(resolvePose(lay(), "end")).toBe(lay().total);
    expect(locate("end")).toEqual({ index: 3, progress: 1 });
  });
  it("takes a frame's name for that frame, settled", () => {
    const { index, progress } = locate("settings.on");
    expect(index).toBe(2);
    expect(progress).toBeCloseTo(SETTLED, 9);
  });
  it("takes a frame that is the scene's last step at the end of the scene", () => {
    expect(locate("settings.off", TURN_OFF)).toEqual({ index: 2, progress: 1 });
  });
  it("takes the name alone for the first time a frame is shown, and name#2 for the second", () => {
    expect(locate("settings.off", TURN_ON_AND_OFF).index).toBe(0);
    expect(locate("settings.off#1", TURN_ON_AND_OFF).index).toBe(0);
    expect(locate("settings.off#2", TURN_ON_AND_OFF).index).toBe(4);
  });
  it("finds nothing for a name the scene shows no frame by, or not that many times", () => {
    expect(resolvePose(lay(), "settings.gone")).toBeUndefined();
    expect(resolvePose(lay(), "settings.on#2")).toBeUndefined();
    expect(resolvePose(lay(TURN_ON_AND_OFF), "settings.off#3")).toBeUndefined();
    expect(resolvePose(lay(), "S2")).toBeUndefined();
  });
  it("reaches a frame called start or end by its first showing", () => {
    const scene = {
      ...TURN_ON,
      steps: [{ frame: "settings.off" }, { frame: "end" }, { frame: "start" }],
    };
    expect(locate("end#1", scene).index).toBe(1);
    expect(locate("start#1", scene).index).toBe(2);
    expect(locate("start", scene).index).toBe(0);
  });
  it("gives the same moment every time", () => {
    const times = Array.from({ length: 5 }, () =>
      resolvePose(lay(), "settings.on"),
    );
    expect(new Set(times).size).toBe(1);
  });
});
