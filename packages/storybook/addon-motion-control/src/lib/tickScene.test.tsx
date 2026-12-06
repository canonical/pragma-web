import type { UseMotionResult } from "@canonical/react-motion-control";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { TURN_ON } from "../testing/fixtures.js";
import renderScenes from "../testing/renderScenes.js";
import tickScene from "./tickScene.js";

afterEach(cleanup);

describe("tickScene", () => {
  it("tells where the scene is and how it plays, and nothing of what waits when nothing does", () => {
    const { findMotion } = renderScenes(TURN_ON);
    expect(tickScene("one", findMotion(TURN_ON.id))).toEqual({
      id: "one",
      position: { index: 0, progress: 0 },
      time: 0,
      playing: false,
      speed: 1,
      loop: true,
    });
  });
  it("tells which step waits for the reader", () => {
    const { findMotion } = renderScenes(TURN_ON);
    const motion: UseMotionResult = {
      ...findMotion(TURN_ON.id),
      position: { index: 1, progress: 0.5 },
      awaiting: 1,
    };
    expect(tickScene("one", motion)).toMatchObject({
      awaiting: 1,
      time: 800 + 0.5 * (motion.timeline?.durations.at(1) as number),
    });
  });
});
