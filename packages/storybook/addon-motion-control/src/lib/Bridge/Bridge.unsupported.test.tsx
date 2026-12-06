import { MotionScene } from "@canonical/react-motion-control";
import { act, cleanup, render } from "@testing-library/react";
import { mockChannel } from "storybook/preview-api";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  EVENT_LISTEN,
  EVENT_READY,
  EVENT_SCENES,
  EVENT_UNSUPPORTED,
  REPORT_INTERVAL,
} from "../../constants.js";
import { frames, TURN_ON } from "../../testing/fixtures.js";
import Bridge from "./Bridge.js";

// A `@canonical/react-motion-control` from before 0.51.0, which has no `MotionProvider`: read through the
// module's namespace, as the bridge reads it, the export is undefined. (Vitest's mock refuses a read of an export
// it was not given, which a real module namespace does not, so the mock gives it as undefined.)
vi.mock("@canonical/react-motion-control", async (load) => ({
  ...(await load<typeof import("@canonical/react-motion-control")>()),
  MotionProvider: undefined,
}));

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("Bridge, with a @canonical/react-motion-control that has no MotionProvider", () => {
  it("leaves the story as it is, and tells a listener it cannot reach the scenes", () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const channel = mockChannel();
    const heard: string[] = [];
    for (const event of [EVENT_READY, EVENT_SCENES, EVENT_UNSUPPORTED]) {
      channel.on(event, () => heard.push(event));
    }
    const { container } = render(
      <Bridge channel={channel} lazy={false}>
        <MotionScene scene={TURN_ON} autoPlay={false}>
          {frames}
        </MotionScene>
      </Bridge>,
    );
    expect(container.querySelector("figure")).toBeTruthy();
    act(() => {
      channel.emit(EVENT_LISTEN, { listener: "panel", ticks: true });
      vi.advanceTimersByTime(REPORT_INTERVAL);
    });
    expect(heard).toEqual([EVENT_READY, EVENT_UNSUPPORTED]);
  });
});
