import { act, renderHook } from "@testing-library/react";
import {
  CURRENT_STORY_WAS_SET,
  STORY_CHANGED,
} from "storybook/internal/core-events";
import { useChannel } from "storybook/manager-api";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  EVENT_COMMAND,
  EVENT_LISTEN,
  EVENT_READY,
  EVENT_RECORDING,
  EVENT_RELEASE,
  EVENT_SCENES,
  EVENT_TICKS,
  EVENT_UNSUPPORTED,
  HEARTBEAT,
} from "../../constants.js";
import { TURN_ON } from "../../testing/fixtures.js";
import makeReport, { makeTick } from "../../testing/makeReport.js";
import useScenes from "./useScenes.js";

// The manager's channel belongs to a running Storybook; here it is stood in for.
vi.mock("storybook/manager-api", () => ({ useChannel: vi.fn() }));

let heard: Record<string, (payload?: never) => void>;
const emit = vi.fn();
const hear = (event: string, payload?: unknown): void =>
  act(() => heard[event]?.(payload as never));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
  heard = {};
  vi.mocked(useChannel).mockImplementation((map) => {
    heard = map as typeof heard;
    return emit;
  });
});
afterEach(() => {
  vi.useRealTimers();
  emit.mockReset();
});

describe("useScenes", () => {
  it("says it listens, again every heartbeat, and that it stops once it is not active", () => {
    const { rerender } = renderHook(
      ({ active }) => useScenes("panel", { active, ticks: true }),
      { initialProps: { active: true } },
    );
    expect(emit.mock.calls).toEqual([
      [EVENT_LISTEN, { listener: "panel", ticks: true }],
    ]);
    act(() => {
      vi.advanceTimersByTime(HEARTBEAT);
    });
    expect(emit).toHaveBeenCalledTimes(2);
    rerender({ active: false });
    expect(emit).toHaveBeenLastCalledWith(EVENT_RELEASE, "panel");
    act(() => {
      vi.advanceTimersByTime(HEARTBEAT * 2);
    });
    expect(emit).toHaveBeenCalledTimes(3);
  });
  it("listens by default, to what scenes there are only", () => {
    renderHook(() => useScenes("lint"));
    expect(emit).toHaveBeenCalledWith(EVENT_LISTEN, {
      listener: "lint",
      ticks: false,
    });
  });
  it("keeps what the preview tells, merging the ticks of the scenes that moved", () => {
    const { result } = renderHook(() => useScenes("panel", { ticks: true }));
    const report = makeReport(TURN_ON);
    hear(EVENT_SCENES, [report]);
    hear(EVENT_TICKS, [makeTick("a"), makeTick("b")]);
    hear(EVENT_TICKS, [makeTick("b", { playing: true })]);
    hear(EVENT_RECORDING, { id: "a", progress: 0.5 });
    expect(result.current.reports).toEqual([report]);
    expect(result.current.ticks).toEqual({
      a: makeTick("a"),
      b: makeTick("b", { playing: true }),
    });
    expect(result.current.recording).toEqual({ id: "a", progress: 0.5 });
  });
  it("forgets the last story when a new one is ready, and says again that it listens", () => {
    const { result } = renderHook(() => useScenes("panel"));
    hear(EVENT_SCENES, [makeReport(TURN_ON)]);
    hear(EVENT_TICKS, [makeTick("a")]);
    hear(EVENT_RECORDING, { id: "a", progress: 0.5 });
    emit.mockClear();
    hear(EVENT_READY);
    expect(result.current).toMatchObject({
      reports: [],
      ticks: {},
      recording: undefined,
    });
    expect(emit).toHaveBeenCalledWith(EVENT_LISTEN, {
      listener: "panel",
      ticks: false,
    });
  });
  it("does not listen again for a new story while it is not active", () => {
    renderHook(() => useScenes("panel", { active: false }));
    hear(EVENT_READY);
    expect(emit).not.toHaveBeenCalled();
  });
  it("sends commands, and forgets how a recording ended once the reader asks for something else", () => {
    const { result } = renderHook(() => useScenes("panel"));
    hear(EVENT_RECORDING, { id: "a", progress: 0.5 });
    act(() => result.current.command({ id: "a", type: "play" }));
    expect(result.current.recording).toEqual({ id: "a", progress: 0.5 });
    hear(EVENT_RECORDING, { id: "a", progress: 1, outcome: "saved" });
    act(() => result.current.command({ id: "a", type: "pause" }));
    expect(result.current.recording).toBeUndefined();
    expect(emit).toHaveBeenCalledWith(EVENT_COMMAND, {
      id: "a",
      type: "pause",
    });
  });
  it("forgets the last story when another is chosen, even one without a bridge", () => {
    const { result } = renderHook(() => useScenes("panel"));
    for (const event of [STORY_CHANGED, CURRENT_STORY_WAS_SET]) {
      hear(EVENT_SCENES, [makeReport(TURN_ON)]);
      hear(EVENT_RECORDING, { id: "a", progress: 0.5 });
      hear(event);
      expect(result.current).toMatchObject({
        reports: [],
        recording: undefined,
      });
    }
  });
  it("keeps no ticks for a listener that does not want them, so it does not draw again as the scenes move", () => {
    let draws = 0;
    const { result } = renderHook(() => {
      draws += 1;
      return useScenes("lint-title");
    });
    const before = draws;
    hear(EVENT_TICKS, [makeTick("a", { playing: true })]);
    expect(result.current.ticks).toEqual({});
    expect(draws).toBe(before);
  });
  it("says when the preview cannot reach the scenes, until another story is chosen", () => {
    const { result } = renderHook(() => useScenes("panel"));
    expect(result.current.unsupported).toBe(false);
    hear(EVENT_UNSUPPORTED);
    expect(result.current.unsupported).toBe(true);
    hear(STORY_CHANGED);
    expect(result.current.unsupported).toBe(false);
  });
});
