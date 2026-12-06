import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { TURN_ON } from "../testing/fixtures.js";
import renderScenes from "../testing/renderScenes.js";
import reportScene from "./reportScene.js";

afterEach(cleanup);

describe("reportScene", () => {
  it("tells of the id, the cast, the frames on the page and the timeline", () => {
    const { findMotion } = renderScenes(TURN_ON);
    const report = reportScene("one", TURN_ON, findMotion(TURN_ON.id));
    expect(report.id).toBe("one");
    expect(report.scene).toBe(TURN_ON);
    expect(report.frames).toEqual(["settings.off", "S1", "settings.on", "S2"]);
    expect(report.timeline.steps).toEqual(TURN_ON.steps);
  });
  it("can be carried by a channel: it holds data, not elements or functions", () => {
    const { findMotion } = renderScenes(TURN_ON);
    const report = reportScene("one", TURN_ON, findMotion(TURN_ON.id));
    expect(JSON.parse(JSON.stringify(report))).toEqual(report);
  });
  it("tells of no frames once the screen is gone", () => {
    const { findMotion, unmount } = renderScenes(TURN_ON);
    const motion = findMotion(TURN_ON.id);
    unmount();
    expect(reportScene("one", TURN_ON, motion).frames).toEqual([]);
  });
});
