import { recordGif, type Shown, saveFile } from "@canonical/motion-control/dom";
import { MotionScene } from "@canonical/react-motion-control";
import { act, cleanup, render } from "@testing-library/react";
import { type ReactNode, StrictMode } from "react";
import { mockChannel } from "storybook/preview-api";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  EVENT_COMMAND,
  EVENT_LISTEN,
  EVENT_READY,
  EVENT_RECORDING,
  EVENT_RELEASE,
  EVENT_SCENES,
  EVENT_TICKS,
  LAPSE,
  REPORT_INTERVAL,
} from "../../constants.js";
import { frames, TURN_OFF, TURN_ON } from "../../testing/fixtures.js";
import type {
  Command,
  Listening,
  Recording,
  SceneReport,
  SceneTick,
} from "../types.js";
import Bridge from "./Bridge.js";

// A recording draws to a canvas and a save presses a link, neither of which the test browser has.
vi.mock("@canonical/motion-control/dom", async (load) => ({
  ...(await load<typeof import("@canonical/motion-control/dom")>()),
  recordGif: vi.fn(),
  recordVideo: vi.fn(),
  saveFile: vi.fn(),
}));

let channel: ReturnType<typeof mockChannel>;
let scenes: SceneReport[][];
let ticks: SceneTick[][];
let recordings: Recording[];
let ready: number;

/** Lets the bridge tell the manager what it gathered. */
const wait = (ms = REPORT_INTERVAL): void =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });
const send = (event: string, payload?: unknown): void =>
  act(() => {
    channel.emit(event, payload);
  });
const ask = (command: Command): void => send(EVENT_COMMAND, command);
const listen = (listening: Partial<Listening> = {}): void =>
  send(EVENT_LISTEN, { listener: "panel", ticks: true, ...listening });
const readScenes = (): SceneReport[] => scenes.at(-1) ?? [];
const readIds = (): string[] => readScenes().map(({ id }) => id);
const readTick = (id: string): SceneTick | undefined =>
  ticks.flat().findLast((tick) => tick.id === id);
/** Lets a recording's promises settle. */
const settle = () => act(async () => {});

const Story = ({ children }: { children?: ReactNode }) => (
  <Bridge channel={channel}>{children}</Bridge>
);
const Scene = ({
  scene = TURN_ON,
  ...props
}: {
  scene?: typeof TURN_ON;
  lazy?: boolean;
  reducedMotion?: boolean;
  show?: Shown;
}) => (
  <MotionScene scene={scene} autoPlay={false} {...props}>
    {frames}
  </MotionScene>
);
const mount = () =>
  render(
    <Story>
      <Scene key="on" />
      <Scene key="off" scene={TURN_OFF} />
    </Story>,
  );

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  channel = mockChannel();
  scenes = [];
  ticks = [];
  recordings = [];
  ready = 0;
  channel.on(EVENT_SCENES, (told: SceneReport[]) => scenes.push(told));
  channel.on(EVENT_TICKS, (told: SceneTick[]) => ticks.push(told));
  channel.on(EVENT_RECORDING, (told: Recording) => recordings.push(told));
  channel.on(EVENT_READY, () => {
    ready += 1;
  });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.mocked(recordGif).mockReset();
  vi.mocked(saveFile).mockReset();
});

describe("Bridge", () => {
  describe("telling the manager", () => {
    it("says it is ready, and tells nothing while nobody listens", () => {
      mount();
      wait(LAPSE);
      expect(ready).toBe(1);
      expect(scenes).toEqual([]);
      expect(ticks).toEqual([]);
    });
    it("tells a listener what scenes there are and where each is, gathering the changes", () => {
      mount();
      listen();
      expect(scenes).toEqual([]);
      wait();
      expect(scenes).toHaveLength(1);
      expect(readScenes().map(({ scene }) => scene.id)).toEqual([
        "turn-on",
        "turn-off",
      ]);
      expect(readScenes().at(0)).not.toHaveProperty("position");
      expect(ticks.at(-1)?.map(({ id }) => id)).toEqual(readIds());
    });
    it("tells of a story without scenes, so the manager forgets the last story's", () => {
      render(<Story>No scene</Story>);
      listen();
      wait();
      expect(scenes).toEqual([[]]);
    });
    it("tells only the scenes that moved, and the scenes again only when one comes or goes", () => {
      mount();
      listen();
      wait();
      const [on, off] = readIds() as [string, string];
      ticks = [];
      ask({ id: on, type: "play" });
      wait();
      expect(scenes).toHaveLength(1);
      expect(ticks.at(-1)?.map(({ id }) => id)).toEqual([on]);
      expect(readTick(on)?.playing).toBe(true);
      expect(readTick(off)).toBeUndefined();
      ask({ id: on, type: "pause" });
      wait();
      ticks = [];
      wait(REPORT_INTERVAL * 4);
      expect(ticks).toEqual([]);
    });
    it("forgets a scene that goes while the story stays, and tells the manager", () => {
      const { rerender } = mount();
      listen();
      wait();
      const [on, off] = readIds();
      rerender(
        <Story>
          <Scene key="off" scene={TURN_OFF} />
        </Story>,
      );
      wait();
      expect(readIds()).toEqual([off]);
      ask({ id: on as string, type: "play" });
      wait();
      expect(readTick(on as string)?.playing).toBe(false);
    });
    it("tells two uses of one cast apart, and moves only the one named", () => {
      render(
        <Story>
          <Scene />
          <Scene />
        </Story>,
      );
      listen();
      wait();
      const ids = readIds();
      expect(new Set(ids).size).toBe(2);
      ask({ id: ids[1] as string, type: "play" });
      wait();
      expect(readTick(ids[1] as string)?.playing).toBe(true);
      expect(readTick(ids[0] as string)?.playing).toBe(false);
    });
    it("tells a listener that does not want ticks only what scenes there are", () => {
      mount();
      listen({ listener: "lint", ticks: false });
      wait();
      expect(scenes).toHaveLength(1);
      expect(ticks).toEqual([]);
    });
    it("tells nothing again to a listener that only says it still listens", () => {
      mount();
      listen();
      wait();
      listen();
      wait();
      expect(scenes).toHaveLength(1);
      expect(ticks).toHaveLength(1);
    });
    it("tells everything again to a listener that comes back, or now wants ticks", () => {
      mount();
      listen({ ticks: false });
      wait();
      listen();
      wait();
      expect(scenes).toHaveLength(2);
      expect(ticks).toHaveLength(1);
      send(EVENT_RELEASE, "panel");
      listen();
      wait();
      expect(scenes).toHaveLength(3);
      expect(ticks).toHaveLength(2);
    });
    it("stops telling a listener that stops, or that stops saying it listens", () => {
      mount();
      listen();
      wait();
      const [on] = readIds() as [string];
      ask({ id: on, type: "play" });
      send(EVENT_RELEASE, "panel");
      wait();
      ask({ id: on, type: "speed" });
      wait();
      expect(readTick(on)?.playing).toBe(false);
      listen();
      wait(LAPSE);
      ticks = [];
      ask({ id: on, type: "speed" });
      wait();
      expect(ticks).toEqual([]);
    });
    it("keeps telling a listener that says it listens before it lapses", () => {
      mount();
      listen();
      wait(LAPSE - 1);
      listen();
      wait(LAPSE - REPORT_INTERVAL * 2);
      const [on] = readIds() as [string];
      ask({ id: on, type: "play" });
      wait();
      expect(readTick(on)?.playing).toBe(true);
    });
    it("stops listening and telling once the story is gone", () => {
      const { unmount } = mount();
      listen();
      unmount();
      wait();
      listen();
      wait();
      expect(scenes).toEqual([]);
    });
  });

  describe("a bridge inside another", () => {
    it("does nothing of its own: the story is joined once, and each command runs once", async () => {
      vi.mocked(recordGif).mockResolvedValue(new Uint8Array());
      render(
        <Story>
          <Story>
            <Scene key="on" />
          </Story>
        </Story>,
      );
      expect(ready).toBe(1);
      listen();
      wait();
      expect(scenes).toHaveLength(1);
      const [on] = readIds() as [string];
      ask({ id: on, type: "speed" });
      wait();
      expect(readTick(on)?.speed).toBe(2);
      ask({ id: on, type: "record", format: "gif" });
      await settle();
      expect(recordGif).toHaveBeenCalledTimes(1);
    });
  });

  describe("what it forces on every scene", () => {
    it("has the toolbar's reduced motion win over a scene's own props", () => {
      render(
        <Bridge channel={channel} reducedMotion>
          <Scene reducedMotion={false} />
        </Bridge>,
      );
      // Under reduced motion a frame comes in at full strength from its first moment.
      expect(
        document.querySelector<HTMLElement>("[data-frame]")?.style.opacity,
      ).toBe("1");
    });
    it("lays out and tells of a scene wherever it stands, though the scene asks to work only near the viewport", () => {
      // A viewport that never says what is in it: a scene that watches it is never laid out.
      vi.stubGlobal(
        "IntersectionObserver",
        class {
          observe(): void {}
          disconnect(): void {}
        },
      );
      render(
        <Story>
          <Scene lazy />
        </Story>,
      );
      listen();
      wait();
      expect(readScenes().map(({ scene }) => scene.id)).toEqual(["turn-on"]);
      vi.unstubAllGlobals();
    });
    it("tells of a scene once under React's strict mode, which takes a scene away before it is laid out", () => {
      render(
        <StrictMode>
          <Story>
            <Scene />
          </Story>
        </StrictMode>,
      );
      listen();
      wait();
      expect(scenes).toHaveLength(1);
      expect(readScenes().map(({ scene }) => scene.id)).toEqual(["turn-on"]);
    });
    it("tells of a scene again when it turns to cuts or back, so the panel words its caption as the figure does", () => {
      const { rerender } = render(
        <Bridge channel={channel}>
          <Scene />
        </Bridge>,
      );
      listen();
      wait();
      expect(readScenes().at(0)?.reduced).toBe(false);
      rerender(
        <Bridge channel={channel} reducedMotion>
          <Scene />
        </Bridge>,
      );
      wait();
      expect(scenes).toHaveLength(2);
      expect(readScenes().at(0)?.reduced).toBe(true);
    });
    it("leaves each scene its screen alone in the frame, whatever the scene asks to show", () => {
      render(
        <Story>
          <Scene show={{ title: true, caption: true, timeline: true }} />
        </Story>,
      );
      const figure = document.querySelector(".motion-figure")?.className ?? "";
      expect(figure).toContain("mo-no-title");
      expect(figure).toContain("mo-no-caption");
      expect(figure).toContain("mo-no-timeline");
    });
  });

  describe("commands", () => {
    it("plays, pauses, changes the speed of, loops, steps and seeks the scene the manager names", () => {
      mount();
      listen();
      wait();
      const [on] = readIds() as [string];
      ask({ id: on, type: "play" });
      wait();
      expect(readTick(on)?.playing).toBe(true);
      ask({ id: on, type: "pause" });
      ask({ id: on, type: "speed" });
      ask({ id: on, type: "loop", on: false });
      wait();
      expect(readTick(on)).toMatchObject({
        playing: false,
        speed: 2,
        loop: false,
      });
      ask({ id: on, type: "step", direction: 1 });
      wait();
      expect(readTick(on)?.position).toEqual({ index: 2, progress: 1 });
      ask({ id: on, type: "seek", time: 0 });
      wait();
      expect(readTick(on)?.position).toEqual({ index: 0, progress: 0 });
    });
    it("leaves alone a command for a scene the story does not have", () => {
      mount();
      listen();
      wait();
      ask({ id: "elsewhere", type: "play" });
      wait();
      expect(ticks.flat().every((tick) => !tick.playing)).toBe(true);
    });
  });

  describe("recording", () => {
    /** A recording that waits, between its moments, for the test to let it go on. */
    const holdRecording = () => {
      let release = (): void => {};
      vi.mocked(recordGif).mockImplementation(async (recorded, options) => {
        options?.onProgress?.(0.5);
        await new Promise<void>((resolve) => {
          release = resolve;
        });
        recorded.poseAt(100);
        return new Uint8Array();
      });
      return () => act(async () => release());
    };
    const start = (): string => {
      listen();
      wait();
      const [on] = readIds() as [string];
      ask({ id: on, type: "record", format: "gif" });
      return on;
    };

    it("says at once that it started, then how far it is, then that the file is saved", async () => {
      const release = holdRecording();
      mount();
      const id = start();
      expect(recordings).toEqual([
        { id, progress: 0 },
        { id, progress: 0.5 },
      ]);
      await release();
      expect(recordings.at(-1)).toEqual({ id, progress: 1, outcome: "saved" });
      expect(saveFile).toHaveBeenCalled();
    });
    it("refuses a second recording in the story while one runs, of any scene, and takes one once it is over", async () => {
      const release = holdRecording();
      mount();
      const id = start();
      const [, other] = readIds() as [string, string];
      ask({ id, type: "record", format: "gif" });
      ask({ id: other, type: "record", format: "gif" });
      expect(recordGif).toHaveBeenCalledTimes(1);
      await release();
      ask({ id: other, type: "record", format: "gif" });
      expect(recordGif).toHaveBeenCalledTimes(2);
    });
    it("cancels a recording whose scene is laid out again, so no file mixes two scenes", async () => {
      const release = holdRecording();
      const { rerender } = mount();
      start();
      rerender(
        <Story>
          <Scene key="on" scene={{ ...TURN_ON, title: "Again" }} />
          <Scene key="off" scene={TURN_OFF} />
        </Story>,
      );
      await release();
      expect(recordings.at(-1)?.outcome).toBe("cancelled");
      expect(saveFile).not.toHaveBeenCalled();
    });
    it("tells a panel that comes while a recording runs how far it is, and not once it is over", async () => {
      const release = holdRecording();
      mount();
      const id = start();
      recordings = [];
      listen({ listener: "panel" });
      expect(recordings).toEqual([]);
      listen({ listener: "again" });
      expect(recordings).toEqual([{ id, progress: 0.5 }]);
      await release();
      recordings = [];
      listen({ listener: "late" });
      expect(recordings).toEqual([]);
    });
    it("cancels a recording the manager cancels, and saves nothing", async () => {
      const release = holdRecording();
      mount();
      const id = start();
      ask({ id, type: "cancel" });
      await release();
      expect(recordings.at(-1)).toEqual({
        id,
        progress: 1,
        outcome: "cancelled",
      });
      expect(saveFile).not.toHaveBeenCalled();
    });
    it("leaves alone a cancel when nothing records", () => {
      mount();
      listen();
      wait();
      const [on] = readIds() as [string];
      ask({ id: on, type: "cancel" });
      expect(recordings).toEqual([]);
    });
    it("cancels a recording whose scene goes", async () => {
      const release = holdRecording();
      const { rerender } = mount();
      start();
      rerender(
        <Story>
          <Scene key="off" scene={TURN_OFF} />
        </Story>,
      );
      await release();
      expect(recordings.at(-1)?.outcome).toBe("cancelled");
      expect(saveFile).not.toHaveBeenCalled();
    });
    it("cancels a recording once the story is gone, and tells the manager nothing more", async () => {
      const release = holdRecording();
      const { unmount } = mount();
      start();
      const told = recordings.length;
      unmount();
      await release();
      expect(recordings).toHaveLength(told);
      expect(saveFile).not.toHaveBeenCalled();
    });
    it("tells the manager why a recording failed", async () => {
      vi.mocked(recordGif)
        .mockRejectedValueOnce(new Error("no canvas"))
        .mockRejectedValueOnce("stopped");
      mount();
      const id = start();
      await settle();
      ask({ id, type: "record", format: "gif" });
      await settle();
      expect(recordings.filter(({ outcome }) => outcome)).toEqual([
        { id, progress: 1, outcome: "failed", error: "no canvas" },
        { id, progress: 1, outcome: "failed", error: "stopped" },
      ]);
    });
  });
});
