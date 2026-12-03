import { describe, expect, it } from "vitest";
import type { Step } from "../cast/index.js";
import { buildTimeline } from "../timeline/index.js";
import {
  KEY_DOWN,
  KEY_LINGER,
  KEY_RUN_FADE,
  KEYS_IN_RUN,
} from "./constants.js";
import describeKeyRun from "./describeKeyRun.js";

const FRAME: Step = { frame: "a", hold: 1000 };
const key = (k: string, ms?: number): Step => ({
  do: "key",
  k,
  ...(ms === undefined ? {} : { ms }),
});
const run = (steps: Step[], index: number, elapsed: number) =>
  describeKeyRun(
    buildTimeline({ id: "r", title: "R", steps }, () => ""),
    index,
    elapsed,
  );
const opacities = (steps: Step[], index: number, elapsed: number) =>
  run(steps, index, elapsed)?.caps.map((cap) => cap.opacity);

describe("describeKeyRun", () => {
  const steps = [FRAME, key("Tab", 1000), key("Tab", 1000), key("Enter", 1000)];

  it("shows nothing before any key, and nothing for a step that follows none", () => {
    expect(run(steps, 0, 500)).toBeUndefined();
    expect(run([FRAME, { do: "wait", ms: 500 }], 1, 100)).toBeUndefined();
  });

  it("brings the newest key in as its step starts, and keeps it to the end of its step", () => {
    expect(opacities(steps, 1, 0)).toEqual([0]);
    expect(opacities(steps, 1, 1000)).toEqual([1]);
    expect(run(steps, 1, 1000)?.caps[0]).toEqual({
      label: "Tab",
      down: false,
      opacity: 1,
    });
  });

  it("presses the newest key while it is down, and only it", () => {
    const pressed = run(steps, 3, 450);
    expect(pressed?.caps.map((cap) => cap.down)).toEqual([false, false, true]);
  });

  it("keeps the earlier keys of the run, oldest first and fainter by age", () => {
    expect(run(steps, 3, 500)?.caps.map((cap) => cap.label)).toEqual([
      "Tab",
      "Tab",
      "Enter",
    ]);
    expect(opacities(steps, 3, 500)).toEqual([
      expect.closeTo(0.3),
      expect.closeTo(0.65),
      1,
    ]);
  });

  it("shows no more keys than a run holds, the faintest at a floor", () => {
    const long = [
      FRAME,
      ...Array.from({ length: 6 }, (_, at) => key(`F${at + 1}`)),
    ];
    const caps = run(long, 6, 500)?.caps ?? [];
    expect(caps.map((cap) => cap.label)).toEqual(["F3", "F4", "F5", "F6"]);
    expect(caps).toHaveLength(KEYS_IN_RUN);
    expect(caps[0]?.opacity).toBe(0.2);
  });

  it("starts a run anew after a step that is not a key", () => {
    const broken = [
      FRAME,
      key("Tab"),
      { do: "wait", ms: 2000 } as Step,
      key("Enter"),
    ];
    expect(run(broken, 3, 300)?.caps.map((cap) => cap.label)).toEqual([
      "Enter",
    ]);
  });

  it("fades the run once a step that is not a key starts", () => {
    const ended = [...steps, { do: "wait", ms: 2000 } as Step];
    expect(opacities(ended, 4, 0)).toEqual([
      expect.closeTo(0.3),
      expect.closeTo(0.65),
      1,
    ]);
    expect(opacities(ended, 4, KEY_RUN_FADE / 2)?.at(-1)).toBeCloseTo(0.5);
    expect(run(ended, 4, KEY_RUN_FADE)).toBeUndefined();
  });

  it("fades a key that waits too long for the next one, from its press", () => {
    const slow = [FRAME, key("Tab", 4000)];
    const press = 4000 * KEY_DOWN;
    expect(opacities(slow, 1, press + KEY_LINGER)).toEqual([1]);
    expect(
      opacities(slow, 1, press + KEY_LINGER + KEY_RUN_FADE / 2)?.[0],
    ).toBeCloseTo(0.5);
    expect(run(slow, 1, press + KEY_LINGER + KEY_RUN_FADE)).toBeUndefined();
  });

  it("measures the linger from the key before while the newest has not been pressed yet", () => {
    const slow = [FRAME, key("Tab", 4000), key("Enter", 10000)];
    // Enter is coming, not yet down: Tab, pressed 2,800 ms before Enter began, has lingered past its time.
    expect(run(slow, 2, 100)).toBeUndefined();
  });

  it("names a key with no name as an empty cap", () => {
    expect(run([FRAME, { do: "key" }], 1, 500)?.caps[0]?.label).toBe("");
  });
});
