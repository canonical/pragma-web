import { IN_VIEW, recordGif, saveFile } from "@canonical/motion-control/dom";
import { MotionScene } from "@canonical/react-motion-control";
import { act, cleanup, render } from "@testing-library/react";
import { Component, type ReactNode, StrictMode } from "react";
import { mockChannel } from "storybook/preview-api";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  EVENT_COMMAND,
  EVENT_LISTEN,
  EVENT_SCENES,
  EVENT_TICKS,
  POSE_RULES_MARK,
  POSED_CLASS,
  POSED_MARK,
  REPORT_INTERVAL,
  SETTLED,
} from "../../constants.js";
import {
  BROKEN,
  frames,
  TURN_OFF,
  TURN_ON,
  TURN_ON_AND_OFF,
} from "../../testing/fixtures.js";
import lintScenes from "../lintScenes.js";
import type { Command, SceneReport, SceneTick } from "../types.js";
import Bridge from "./Bridge.js";

// A recording draws to a canvas and a save presses a link, neither of which the test browser has.
vi.mock("@canonical/motion-control/dom", async (load) => ({
  ...(await load<typeof import("@canonical/motion-control/dom")>()),
  recordGif: vi.fn(),
  saveFile: vi.fn(),
}));

let channel: ReturnType<typeof mockChannel>;
let scenes: SceneReport[][];
let ticks: SceneTick[][];
let frame: ReturnType<typeof vi.spyOn>;

/** Lets the scenes that wait at their pose be drawn, and a recording's promises settle. */
const settle = () => act(async () => {});
const wait = (ms = REPORT_INTERVAL): void =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });
const send = (event: string, payload?: unknown): void =>
  act(() => {
    channel.emit(event, payload);
  });
const ask = (command: Command): void => send(EVENT_COMMAND, command);
/** Has a panel listen, and gives what the bridge tells it: the scenes, and where each last was. */
const hear = () => {
  send(EVENT_LISTEN, { listener: "panel", ticks: true });
  wait();
  const reports = scenes.at(-1) ?? [];
  return {
    reports,
    ids: reports.map(({ id }) => id),
    readTick: (id: string) => ticks.flat().findLast((tick) => tick.id === id),
  };
};

type Cast = typeof TURN_ON;
const Scene = ({
  scene = TURN_ON,
  ...props
}: {
  scene?: Cast;
  autoPlay?: boolean;
  reducedMotion?: boolean;
}) => (
  <MotionScene scene={scene} {...props}>
    {frames}
  </MotionScene>
);
const Story = ({
  pose,
  reducedMotion,
  casts = [TURN_ON],
}: {
  pose?: string;
  reducedMotion?: boolean;
  casts?: Cast[];
}) => (
  <Bridge channel={channel} pose={pose} reducedMotion={reducedMotion}>
    {casts.map((scene) => (
      <Scene key={scene.id} scene={scene} />
    ))}
  </Bridge>
);
/** Shows a story held at a pose, drawn. */
const pose = async (at: string | undefined, casts?: Cast[]) => {
  const rendered = render(<Story pose={at} casts={casts} />);
  await settle();
  return rendered;
};
const findFigures = (container: HTMLElement): HTMLElement[] =>
  Array.from(container.querySelectorAll("figure"));
/** The name of the frame each figure shows. */
const readFrames = (container: HTMLElement): (string | undefined)[] =>
  findFigures(container).map(
    (figure) =>
      figure.querySelector<HTMLElement>("[data-current]")?.dataset.frame,
  );
const readMarks = (container: HTMLElement): (string | null)[] =>
  findFigures(container).map((figure) => figure.getAttribute(POSED_MARK));
const isPosed = (figure: HTMLElement | undefined): boolean =>
  figure?.classList.contains(POSED_CLASS) === true;

/** Stands in for a story's canvas: it keeps what the story threw. */
class Canvas extends Component<
  { children: ReactNode },
  { error: Error | undefined }
> {
  state: { error: Error | undefined } = { error: undefined };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    const { error } = this.state;
    return error ? <output>{error.message}</output> : this.props.children;
  }
}

/** A viewport a test moves a scene's screen in and out of. */
const standInViewport = () => {
  const watchers: {
    seen: (entries: object[]) => void;
    targets: Element[];
    threshold: unknown;
  }[] = [];
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      targets: Element[] = [];
      constructor(
        readonly seen: (entries: object[]) => void,
        { threshold }: IntersectionObserverInit = {},
      ) {
        watchers.push({ seen, targets: this.targets, threshold });
      }
      observe(target: Element): void {
        this.targets.push(target);
      }
      unobserve(): void {}
      disconnect(): void {}
    },
  );
  return (isIntersecting: boolean): void =>
    act(() => {
      for (const { seen, targets, threshold } of watchers) {
        if (threshold !== IN_VIEW) continue;
        seen(targets.map((target) => ({ target, isIntersecting })));
      }
    });
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  channel = mockChannel();
  scenes = [];
  ticks = [];
  channel.on(EVENT_SCENES, (told: SceneReport[]) => scenes.push(told));
  channel.on(EVENT_TICKS, (told: SceneTick[]) => ticks.push(told));
  frame = vi.spyOn(globalThis, "requestAnimationFrame");
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.mocked(recordGif).mockReset();
  vi.mocked(saveFile).mockReset();
  for (const sheet of document.querySelectorAll(`style[${POSE_RULES_MARK}]`)) {
    sheet.remove();
  }
});

describe("Bridge, for a story with a pose", () => {
  describe("drawing the pose", () => {
    it("draws a scene that would start by itself at the frame the pose names, settled and still", async () => {
      const { container } = await pose("settings.on");
      expect(readFrames(container)).toEqual(["settings.on"]);
      const { ids, readTick } = hear();
      const tick = readTick(ids.at(0) as string);
      expect(tick?.position.index).toBe(2);
      expect(tick?.position.progress).toBeCloseTo(SETTLED, 9);
      expect(tick?.playing).toBe(false);
    });
    it("never starts the scene's clock", async () => {
      await pose("settings.on");
      wait(5000);
      expect(frame).not.toHaveBeenCalled();
    });
    it("draws start at the first frame, settled, and end at the scene's last moment", async () => {
      const start = await pose("start");
      expect(hear().readTick(hear().ids.at(0) as string)?.position).toEqual({
        index: 0,
        progress: SETTLED,
      });
      start.unmount();
      await pose("end");
      expect(hear().readTick(hear().ids.at(0) as string)?.position).toEqual({
        index: 3,
        progress: 1,
      });
    });
    it("draws a frame the scene shows twice at its first showing by its name, and at its second by name#2", async () => {
      const first = await pose("settings.off", [TURN_ON_AND_OFF]);
      expect(hear().readTick(hear().ids.at(0) as string)?.position.index).toBe(
        0,
      );
      first.unmount();
      const { container } = await pose("settings.off#2", [TURN_ON_AND_OFF]);
      expect(hear().readTick(hear().ids.at(0) as string)?.position.index).toBe(
        4,
      );
      expect(readFrames(container)).toEqual(["settings.off"]);
      expect(readMarks(container)).toEqual(["settings.off#2"]);
    });
    it("draws every scene of the story at the pose, each at its own moment of it", async () => {
      const { container } = await pose("settings.on", [TURN_ON, TURN_OFF]);
      expect(readFrames(container)).toEqual(["settings.on", "settings.on"]);
      const { ids, readTick } = hear();
      expect(ids.map((id) => readTick(id)?.position.index)).toEqual([2, 0]);
    });
    it("draws the pose in a story React checks by mounting it twice", async () => {
      const { container } = render(
        <StrictMode>
          <Story pose="settings.on" />
        </StrictMode>,
      );
      await settle();
      expect(readFrames(container)).toEqual(["settings.on"]);
      expect(readMarks(container)).toEqual(["settings.on"]);
      expect(frame).not.toHaveBeenCalled();
    });
    it("leaves a story without a pose to play", () => {
      const { container } = render(<Story />);
      expect(frame).toHaveBeenCalled();
      expect(readMarks(container)).toEqual([null]);
      expect(isPosed(findFigures(container).at(0))).toBe(false);
    });
  });

  describe("the marks of a posed scene", () => {
    it("marks the figure with the pose once it is drawn, for a test to wait for", async () => {
      const { container } = render(<Story pose="end" />);
      expect(readMarks(container)).toEqual([null]);
      await settle();
      expect(readMarks(container)).toEqual(["end"]);
    });
    it("gives the figure the class under which nothing moves by itself and no symbol shows, and the page its rules once", async () => {
      const { container } = await pose("settings.on", [TURN_ON, TURN_OFF]);
      expect(findFigures(container).map(isPosed)).toEqual([true, true]);
      expect(
        document.querySelectorAll(`style[${POSE_RULES_MARK}]`),
      ).toHaveLength(1);
    });
    it("marks what holds the screen of a figure of another shape", async () => {
      const { container } = render(
        <Bridge channel={channel} pose="end">
          <section>
            <MotionScene scene={TURN_ON}>{frames}</MotionScene>
          </section>
        </Bridge>,
      );
      await settle();
      expect(readMarks(container)).toEqual(["end"]);
    });
    it("tells the manager of the pose with each scene", async () => {
      await pose("end");
      expect(hear().reports.map((report) => report.pose)).toEqual(["end"]);
    });
  });

  describe("the same picture every time", () => {
    it("draws a posed story to the same page, byte for byte, however many times it is shown", async () => {
      const drawn: string[] = [];
      for (const _ of Array.from({ length: 6 })) {
        const { container, unmount } = await pose("settings.on", [
          TURN_ON,
          TURN_ON_AND_OFF,
        ]);
        drawn.push(container.innerHTML);
        unmount();
      }
      expect(drawn.at(0)).toContain(`${POSED_MARK}="settings.on"`);
      expect(new Set(drawn).size).toBe(1);
    });
    it("draws the same page for reduced motion as for full motion", async () => {
      const drawn: string[] = [];
      for (const reducedMotion of [false, true]) {
        for (const at of ["start", "settings.on", "end"]) {
          const { container, unmount } = render(
            <Story pose={at} reducedMotion={reducedMotion} />,
          );
          await settle();
          drawn.push(container.innerHTML);
          unmount();
        }
      }
      expect(drawn.slice(3)).toEqual(drawn.slice(0, 3));
      expect(new Set(drawn).size).toBe(3);
    });
    it("is not moved by the viewport: a scene below the fold is drawn at its pose and stays there when it comes into view", async () => {
      const see = standInViewport();
      const { container } = render(<Story pose="settings.on" />);
      see(false);
      await settle();
      const before = container.innerHTML;
      expect(readMarks(container)).toEqual(["settings.on"]);
      see(true);
      see(false);
      see(true);
      wait(5000);
      expect(container.innerHTML).toBe(before);
      expect(frame).not.toHaveBeenCalled();
    });
    it("draws a scene again at its pose when it is laid out again, which sends it to its start", async () => {
      const { container, rerender } = await pose("settings.on");
      rerender(<Story pose="settings.on" casts={[{ ...TURN_ON }]} />);
      expect(readMarks(container)).toEqual([null]);
      await settle();
      expect(readMarks(container)).toEqual(["settings.on"]);
      expect(readFrames(container)).toEqual(["settings.on"]);
    });
    it("draws nothing for a scene that went before it could be drawn", async () => {
      const { unmount } = render(<Story pose="end" />);
      unmount();
      await settle();
      expect(document.querySelector(`[${POSED_MARK}]`)).toBeNull();
    });
  });

  describe("the reader", () => {
    it("plays a posed scene on from its pose, and it is posed no longer", async () => {
      const { container } = await pose("settings.on");
      const { ids, readTick } = hear();
      const id = ids.at(0) as string;
      ask({ id, type: "play" });
      expect(frame).toHaveBeenCalled();
      expect(readMarks(container)).toEqual([null]);
      expect(isPosed(findFigures(container).at(0))).toBe(false);
      wait();
      expect(readTick(id)).toMatchObject({
        position: { index: 2 },
        playing: true,
      });
    });
    it("lets go of a scene the reader pauses, steps, scrubs or records, and of that scene alone", async () => {
      vi.mocked(recordGif).mockResolvedValue(new Uint8Array());
      for (const command of [
        { type: "pause" },
        { type: "step", direction: 1 },
        { type: "seek", time: 100 },
        { type: "record", format: "gif" },
      ] as const) {
        const { container, unmount } = await pose("settings.on", [
          TURN_ON,
          TURN_OFF,
        ]);
        ask({ id: hear().ids.at(0) as string, ...command });
        await settle();
        expect(findFigures(container).map(isPosed)).toEqual([false, true]);
        expect(readMarks(container)).toEqual([null, "settings.on"]);
        unmount();
      }
    });
    it("keeps a scene posed while the reader changes its speed or whether it loops", async () => {
      const { container } = await pose("settings.on");
      const id = hear().ids.at(0) as string;
      ask({ id, type: "speed" });
      ask({ id, type: "loop", on: false });
      expect(readMarks(container)).toEqual(["settings.on"]);
    });
    it("leaves a scene the reader took over where they put it when it is laid out again", async () => {
      const { container, rerender } = await pose("settings.on");
      ask({ id: hear().ids.at(0) as string, type: "pause" });
      rerender(<Story pose="settings.on" casts={[{ ...TURN_ON }]} />);
      await settle();
      expect(readMarks(container)).toEqual([null]);
      expect(readFrames(container)).toEqual(["settings.off"]);
    });
  });

  describe("a pose that changes", () => {
    it("draws every scene at the new pose, one the reader was playing too", async () => {
      const { container, rerender } = await pose("settings.on");
      ask({ id: hear().ids.at(0) as string, type: "play" });
      rerender(<Story pose="start" />);
      await settle();
      expect(readMarks(container)).toEqual(["start"]);
      expect(readFrames(container)).toEqual(["settings.off"]);
      const { ids, readTick } = hear();
      expect(readTick(ids.at(0) as string)?.playing).toBe(false);
    });
    it("lets the scenes of a story that loses its pose go, and they start by themselves", async () => {
      const { container, rerender } = await pose("settings.on");
      expect(frame).not.toHaveBeenCalled();
      rerender(<Story />);
      expect(readMarks(container)).toEqual([null]);
      expect(isPosed(findFigures(container).at(0))).toBe(false);
      expect(frame).toHaveBeenCalled();
    });
  });

  describe("a pose a scene has not got", () => {
    const fail = async (at: string, casts: Cast[]) => {
      // React says on the console what the canvas caught.
      vi.spyOn(console, "error").mockImplementation(() => {});
      const rendered = render(
        <Canvas>
          <Story pose={at} casts={casts} />
        </Canvas>,
      );
      await settle();
      return rendered;
    };
    it("fails the story with an error that names the scene, the pose and the poses the scene has", async () => {
      const { container } = await fail("settings.gone", [TURN_ON]);
      expect(container.querySelector("output")?.textContent).toBe(
        'motion: scene turn-on: the pose "settings.gone" names no frame the scene shows. Its poses are start, settings.off, settings.on, end.',
      );
      expect(container.querySelector("figure")).toBeNull();
    });
    it("fails a story of several scenes when one of them has not got it, and draws none at another moment", async () => {
      const { container } = await fail("settings.gone", [BROKEN, TURN_ON]);
      expect(container.querySelector("output")?.textContent).toBe(
        'motion: scene turn-on: the pose "settings.gone" names no frame the scene shows. Its poses are start, settings.off, settings.on, end.',
      );
      expect(document.querySelector(`[${POSED_MARK}]`)).toBeNull();
    });
    it("tells the manager of the scenes before the story goes, with nobody listening, so the lint panel names the error", async () => {
      await fail("settings.off#2", [TURN_ON, TURN_ON_AND_OFF]);
      const told = scenes.at(-1) ?? [];
      expect(told.map((report) => report.pose)).toEqual([
        "settings.off#2",
        "settings.off#2",
      ]);
      expect(lintScenes(told).lines).toContain(
        'error    scene turn-on: the pose "settings.off#2" names no frame the scene shows. Its poses are start, settings.off, settings.on, end.',
      );
    });
    it("tells a panel that opens once the story is gone, until a story is shown again", async () => {
      await fail("settings.gone", [TURN_ON]);
      scenes.length = 0;
      send(EVENT_LISTEN, { listener: "lint", ticks: false });
      expect(scenes.at(-1)?.map((report) => report.pose)).toEqual([
        "settings.gone",
      ]);
      scenes.length = 0;
      cleanup();
      await pose("end");
      send(EVENT_LISTEN, { listener: "lint", ticks: false });
      expect(scenes).toEqual([]);
      wait();
      expect(scenes.at(-1)?.map((report) => report.pose)).toEqual(["end"]);
    });
  });
});
